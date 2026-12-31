// Referral codes and yard signs.
//
// Each code is either a yard sign (kind 'sign', placed at a job address) or a
// shareable link (kind 'link', given to a customer). Both open /r/CODE, which
// counts the scan, remembers the code in a cookie and sends the visitor to the
// offer page. The next lead or estimate request from that browser is credited
// to the code.

import crypto from 'node:crypto';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { REF_OFFERS } from '../config/referrals.js';
import { SITE } from '../config/site.js';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
export const REF_CODE = /^[A-HJ-NP-Z2-9]{6}$/;
export const REF_COOKIE = 'ref';
export const REF_COOKIE_DAYS = 60;

export const normalizeCode = (c) => String(c || '').trim().toUpperCase();

function newCode() {
  const bytes = crypto.randomBytes(6);
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
}

const clean = (v, max = 200) => String(v ?? '').trim().slice(0, max);

export async function createRefCode(db, input) {
  const offer = clean(input.offer, 40);
  if (!REF_OFFERS[offer] || (REF_OFFERS[offer].retired && !input.allowRetired)) throw Object.assign(new Error('Pick an offer.'), { statusCode: 400 });
  const kind = input.kind === 'link' ? 'link' : 'sign';
  for (let i = 0; i < 5; i += 1) {
    const code = newCode();
    const { rows } = await db.query(
      `insert into ref_codes (code, kind, offer, label, referrer_name, referrer_email, referrer_phone, lead_id)
       values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (code) do nothing returning *`,
      [code, kind, offer, clean(input.label), clean(input.referrerName, 120), clean(input.referrerEmail, 200).toLowerCase(),
        clean(input.referrerPhone, 40), input.leadId || null],
    );
    if (rows[0]) return rows[0];
  }
  throw new Error('Could not create a code. Try again.');
}

export async function updateRefCode(db, code, input) {
  const sets = [];
  const vals = [normalizeCode(code)];
  const put = (col, v) => { vals.push(v); sets.push(`${col} = $${vals.length}`); };
  if ('active' in input) put('active', Boolean(input.active));
  if ('label' in input) put('label', clean(input.label));
  if ('referrerName' in input) put('referrer_name', clean(input.referrerName, 120));
  if ('referrerEmail' in input) put('referrer_email', clean(input.referrerEmail, 200).toLowerCase());
  if ('referrerPhone' in input) put('referrer_phone', clean(input.referrerPhone, 40));
  if (!sets.length) return (await db.query('select * from ref_codes where code = $1', vals)).rows[0] || null;
  const { rows } = await db.query(`update ref_codes set ${sets.join(', ')} where code = $1 returning *`, vals);
  return rows[0] || null;
}

/** A scan of /r/CODE. Returns the active code, or null. */
export async function recordScan(db, code) {
  const c = normalizeCode(code);
  if (!REF_CODE.test(c)) return null;
  const { rows } = await db.query(
    `update ref_codes set scans = scans + 1, last_scan_at = now() where code = $1 and active returning *`,
    [c],
  );
  return rows[0] || null;
}

/**
 * The code to credit for a new lead or estimate request, or null. The code
 * must exist and be active, and people cannot refer themselves.
 */
export async function creditableCode(db, code, email) {
  const c = normalizeCode(code);
  if (!REF_CODE.test(c)) return null;
  const { rows } = await db.query('select * from ref_codes where code = $1 and active', [c]);
  const r = rows[0];
  if (!r) return null;
  if (r.referrer_email && r.referrer_email === String(email || '').trim().toLowerCase()) return null;
  return r;
}

export function describeRef(r) {
  if (!r) return '';
  const who = [r.referrer_name, r.label].filter(Boolean).join(', ');
  return `${r.kind === 'sign' ? 'Yard sign' : 'Referral link'} ${r.code}${who ? ` (${who})` : ''}`;
}

export const refUrl = (publicUrl, code) => `${publicUrl}/r/${code}`;

export function refTarget(r, publicUrl = '') {
  const offer = REF_OFFERS[r.offer] || REF_OFFERS['pool-special'];
  const q = new URLSearchParams({
    utm_source: r.kind === 'sign' ? 'yard_sign' : 'referral',
    utm_medium: r.kind === 'sign' ? 'qr' : 'link',
    utm_campaign: r.offer,
    utm_content: r.code,
  });
  return `${publicUrl}${offer.path}?${q}`;
}

/** The customer's own share link, created once per lead when the offer has a reward. */
export async function linkForLead(db, lead, offer) {
  if (!REF_OFFERS[offer]?.reward) return null;
  const existing = (await db.query(`select * from ref_codes where lead_id = $1 and kind = 'link' and offer = $2`, [lead.id, offer])).rows[0];
  if (existing) return existing;
  return createRefCode(db, {
    kind: 'link', offer, label: lead.address, referrerName: lead.name, referrerEmail: lead.email, referrerPhone: lead.phone, leadId: lead.id, allowRetired: true,
  });
}

// ---------- QR and yard sign ----------

export async function qrSvg(text) {
  return QRCode.toString(text, { type: 'svg', errorCorrectionLevel: 'M', margin: 2, color: { dark: '#000000', light: '#ffffff' } });
}

const GREEN = '#1f5c35';
const BLACK = '#0b0b0b';
const PT = 72; // points per inch

function fitText(doc, text, maxWidth, size, font = 'Helvetica-Bold') {
  let s = size;
  doc.font(font).fontSize(s);
  while (s > 10 && doc.widthOfString(text) > maxWidth) { s -= 2; doc.fontSize(s); }
  return s;
}

function centered(doc, text, y, size, color, maxWidth, font = 'Helvetica-Bold') {
  const s = fitText(doc, text, maxWidth, size, font);
  doc.fillColor(color).text(text, 0, y, { width: doc.page.width, align: 'center', lineBreak: false });
  return s;
}

/**
 * 18 x 24 inch yard sign as a print-ready PDF (vector QR and text, 0.125 in
 * bleed on every side). Returns a Buffer.
 */
export async function signPdf(r, publicUrl) {
  const offer = REF_OFFERS[r.offer];
  const url = refUrl(publicUrl, r.code);
  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const bleed = 0.125 * PT;
  const W = 18 * PT + 2 * bleed;
  const H = 24 * PT + 2 * bleed;
  const doc = new PDFDocument({ size: [W, H], margin: 0, info: { Title: `${offer.name} yard sign ${r.code}`, Author: SITE.businessName } });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise((res) => doc.on('end', () => res(Buffer.concat(chunks))));
  const inner = W - 2 * bleed - 1.5 * PT; // text area with 0.75 in safe margin

  // Top band: business name.
  const topH = bleed + 3 * PT;
  doc.rect(0, 0, W, topH).fill(BLACK);
  centered(doc, 'REVIVE SERVICES', bleed + 0.55 * PT, 118, '#ffffff', inner);
  centered(doc, 'OF CENTRAL FLORIDA', bleed + 2.05 * PT, 50, '#8fd19e', inner);

  // Headline and offer lines.
  let y = topH + 0.45 * PT;
  for (const line of offer.sign.headline) {
    const s = centered(doc, line, y, offer.sign.big ? 120 : 140, BLACK, inner);
    y += s * 0.98;
  }
  if (offer.sign.big) {
    y += 0.05 * PT;
    const s = centered(doc, offer.sign.big, y, 200, GREEN, inner);
    y += s * 0.92;
  }
  y += 0.1 * PT;
  for (const line of offer.sign.lines) {
    const s = centered(doc, line, y, offer.sign.big ? 54 : 66, BLACK, inner, 'Helvetica');
    y += s * 1.18;
  }

  // QR code, as large as the space allows (8 to 10 in), with a quiet zone.
  const bottomH = bleed + 3.1 * PT;
  const ctaH = 1.25 * PT;
  const avail = H - bottomH - ctaH - y - 0.35 * PT;
  const qrSize = Math.max(6 * PT, Math.min(10 * PT, avail));
  const n = qr.modules.size;
  const quiet = 2;
  const cell = qrSize / (n + 2 * quiet);
  const qx = (W - qrSize) / 2;
  const qy = y + 0.15 * PT + Math.max(0, (avail - qrSize) / 2); // center in leftover space
  doc.rect(qx, qy, qrSize, qrSize).fill('#ffffff');
  doc.fillColor(BLACK);
  for (let row = 0; row < n; row += 1) {
    for (let col = 0; col < n; col += 1) {
      if (qr.modules.get(row, col)) doc.rect(qx + (col + quiet) * cell, qy + (row + quiet) * cell, cell + 0.2, cell + 0.2);
    }
  }
  doc.fill(BLACK);

  // Call to action under the code, then the phone band.
  centered(doc, offer.sign.cta, qy + qrSize + 0.12 * PT, 78, GREEN, inner);
  doc.rect(0, H - bottomH, W, bottomH).fill(GREEN);
  centered(doc, SITE.phoneDisplay, H - bottomH + 0.4 * PT, 150, '#ffffff', inner);
  const host = publicUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
  centered(doc, host, H - bottomH + 2.1 * PT, 44, '#ffffff', inner, 'Helvetica');
  // Small code for the owner's records, in the bottom bleed-safe corner.
  doc.font('Helvetica').fontSize(16).fillColor('#ffffff')
    .text(r.code, W - bleed - 1.6 * PT, H - bleed - 0.45 * PT, { width: 1.4 * PT, align: 'right', lineBreak: false });
  doc.end();
  return done;
}
