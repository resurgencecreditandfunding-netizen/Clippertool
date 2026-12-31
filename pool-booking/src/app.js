import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';

import { MONTHS, POOL_SPECIAL_ON, REDIRECTS, SITE } from '../config/site.js';

// Keep tracking tags (utm_*, fbclid) when an old address redirects.
const withQuery = (to, url) => { const q = url.indexOf('?'); return q < 0 ? to : to + url.slice(q); };
import {
  BookingError, adminBookLead, adminUpdateBooking, availabilitySummary, getMonthConfig, isPromoMonth, loadMonth,
  monthLabel, reserveSlot, saveMonthConfig,
} from './calendar.js';
import { publicView, isIsoDate } from './schedule.js';
import { PHOTO_KEY } from './storage.js';
import { templates, answerRows } from './mail.js';
import { fbcFromClick } from './meta.js';
import { bookingIcs, googleCalendarUrl } from './ics.js';
import { buildSite } from './site/index.js';
import { pic, gallery, reviewsHtml } from './site/render.js';
import { finishPicker } from './site/picker.js';
import { CARD, vcard } from './site/card.js';
import { OFFER_HERO, SIGN_PHOTOS } from '../config/projects.js';
import { FINISHES, TILES, finishName, tileName } from '../config/finishes.js';
import { PRICES, quote, quoteText } from './pricing.js';
import { visitBy } from './schedule.js';
import { validateInquiry, inquiryRows, INQUIRY_STATUSES, serviceNames } from './inquiries.js';
import { REF_OFFERS } from '../config/referrals.js';
import {
  REF_COOKIE, REF_COOKIE_DAYS, createRefCode, creditableCode, describeRef, linkForLead, normalizeCode, qrSvg, recordScan, refTarget,
  refUrl, signPdf, updateRefCode,
} from './referrals.js';
import {
  CONDITION_LABELS, OPTION_LABELS, STATUS_LABELS, escapeHtml, hmac, prettyDate, randomToken, safeEqual, todayIn,
} from './util.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(here, '..', 'public');
const zipData = JSON.parse(fs.readFileSync(path.join(here, '..', 'config', 'service-zips.json'), 'utf8'));

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'landing_url', 'referrer'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// One CSV cell. Values that start like a formula get a leading quote so
// spreadsheets do not run them.
export function csvCell(v) {
  let s = v === null || v === undefined ? '' : v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function lookupZip(zip) {
  const hit = zipData.zips[zip];
  return hit ? { inArea: true, county: hit.county, city: hit.city } : { inArea: false, county: null, city: null };
}

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

// Tiny fixed-window rate limiter, per IP and route group.
function limiter(max, windowMs) {
  const hits = new Map();
  return (key) => {
    const now = Date.now();
    const e = hits.get(key);
    if (!e || now - e.start > windowMs) {
      hits.set(key, { start: now, n: 1 });
      if (hits.size > 5000) hits.clear();
      return true;
    }
    e.n += 1;
    return e.n <= max;
  };
}

export async function buildApp({ db, storage, mailer, meta, env = process.env, now = () => new Date(), logger = false }) {
  // POOL_SPECIAL=on in the environment brings the pool resurfacing special back without a code change.
  const poolOn = POOL_SPECIAL_ON || env.POOL_SPECIAL === 'on';
  const app = Fastify({ logger, trustProxy: true, bodyLimit: 6 * 1024 * 1024 });
  const secret = env.SESSION_SECRET || (() => {
    if (env.NODE_ENV === 'production') throw new Error('SESSION_SECRET must be set in production');
    return crypto.randomBytes(32).toString('hex');
  })();
  const publicUrl = (env.PUBLIC_URL || 'http://localhost:3000').replace(/\/$/, '');
  const secureCookie = env.NODE_ENV === 'production';
  const today = () => (env.FAKE_TODAY && env.NODE_ENV !== 'production' ? env.FAKE_TODAY : todayIn(SITE.timezone, now()));
  const uploadLimit = limiter(40, 10 * 60 * 1000);
  const leadLimit = limiter(10, 10 * 60 * 1000);
  const bookLimit = limiter(20, 10 * 60 * 1000);

  // Signed photo link. Emails and CSV need absolute links; admin uses relative ones.
  const signPhoto = (key, ttlSec, absolute = true) => {
    const exp = Math.floor(Date.now() / 1000) + ttlSec;
    return `${absolute ? publicUrl : ''}/p/${key}?e=${exp}&s=${hmac(secret, `${key}|${exp}`)}`;
  };

  app.addContentTypeParser(['image/jpeg'], { parseAs: 'buffer' }, (req, body, done) => done(null, body));

  app.addHook('onSend', async (req, reply, payload) => {
    reply.header('x-content-type-options', 'nosniff');
    reply.header('referrer-policy', 'strict-origin-when-cross-origin');
    reply.header(
      'content-security-policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://connect.facebook.net", // eval: heic2any (HEIC decoder)
        "img-src 'self' data: blob: https://www.facebook.com",
        "connect-src 'self' https://www.facebook.com https://connect.facebook.net",
        "worker-src 'self' blob:",
        "style-src 'self' 'unsafe-inline'",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; '),
    );
    return payload;
  });

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof BookingError) return reply.code(err.status).send({ error: err.code, message: err.message });
    if (err.statusCode && err.statusCode < 500) return reply.code(err.statusCode).send({ error: 'bad_request', message: err.message });
    req.log.error(err);
    return reply.code(500).send({ error: 'server_error', message: `Something went wrong. Call ${SITE.phoneDisplay}.` });
  });

  // ---------- Landing page ----------
  const pageTemplate = fs.readFileSync(path.join(here, '..', 'views', 'index.html'), 'utf8');
  let pageCache = { at: 0, html: '' };
  async function renderPage() {
    if (Date.now() - pageCache.at < 30_000) return pageCache.html;
    const avail = await availabilitySummary(db, today());
    const line = (a) =>
      a.openCount > 0
        ? `${a.openCount} ${a.openCount === 1 ? 'date' : 'dates'} open in ${a.label}`
        : a.soonCount > 0 ? `${a.label} dates opening soon` : `${a.label} is fully booked`;
    let html = pageTemplate
      .replaceAll('{{PHONE}}', escapeHtml(SITE.phoneDisplay))
      .replaceAll('{{PHONE_E164}}', escapeHtml(SITE.phoneE164))
      .replaceAll('{{LICENSE_LINE}}', SITE.license ? `<br>License #${escapeHtml(SITE.license)}` : '')
      .replaceAll('{{BUSINESS}}', escapeHtml(SITE.businessName))
      .replaceAll('{{PIXEL_ID}}', escapeHtml(env.META_PIXEL_ID || ''))
      .replaceAll('{{SITE_URL}}', escapeHtml(publicUrl))
      .replaceAll('{{CANONICAL}}', escapeHtml(`${publicUrl}/pool-resurfacing-special/`))
      .replace('{{REVIEWS}}', reviewsHtml())
      .replace('{{FINISH_PICKER}}', finishPicker())
      .replace('{{SIGN_GALLERY}}', gallery(SIGN_PHOTOS['pool-renovation']))
      .replaceAll('{{GOOGLE_REVIEWS}}', escapeHtml(SITE.googleReviews))
      .replaceAll('{{GOOGLE_WRITE_REVIEW}}', escapeHtml(SITE.googleWriteReview))
      .replace('{{OFFER_HERO}}', OFFER_HERO.map(([k, label], i) => `<figure>${pic(k, { eager: i === 0, caption: false, sizes: '(min-width:700px) 330px, 46vw' }).replace(/^<figure class="pic">|<\/figure>$/g, '')}<figcaption>${escapeHtml(label)}</figcaption></figure>`).join(''))
      .replaceAll('{{AVAIL_JSON}}', JSON.stringify(avail).replace(/</g, '\\u003c'))
      .replaceAll('{{PRICES_JSON}}', JSON.stringify(PRICES));
    for (const a of avail) html = html.replaceAll(`{{AVAIL:${a.month}}}`, escapeHtml(line(a)));
    pageCache = { at: Date.now(), html };
    return html;
  }
  const invalidatePage = () => { pageCache.at = 0; };

  // The ad landing page for the resurfacing offer.
  app.get('/pool-resurfacing-special/', async (req, reply) => (poolOn
    ? reply.type('text/html; charset=utf-8').header('cache-control', 'no-cache').send(await renderPage())
    : reply.redirect(withQuery('/', req.url), 301)));
  for (const [from, to] of Object.entries(REDIRECTS)) app.get(from, (req, reply) => reply.redirect(withQuery(to, req.url), 301));

  // ---------- Website ----------
  const site = buildSite({ url: publicUrl, pixelId: env.META_PIXEL_ID || '', poolSpecialOn: poolOn });
  const html = (reply, body, code = 200) => reply.code(code).type('text/html; charset=utf-8').header('cache-control', 'public, max-age=300').send(body);
  for (const [p, page] of site.pages) app.get(p, (req, reply) => html(reply, page.html));
  app.get('/sitemap.xml', (req, reply) => reply.type('application/xml').header('cache-control', 'public, max-age=3600').send(site.sitemap));
  app.get('/robots.txt', (req, reply) => reply.type('text/plain').header('cache-control', 'public, max-age=3600').send(site.robots));

  // www and trailing-slash redirects keep one URL per page for search engines.
  const canonicalHost = (env.CANONICAL_HOST || '').toLowerCase();
  app.addHook('onRequest', async (req, reply) => {
    if (canonicalHost && req.hostname?.toLowerCase() === `www.${canonicalHost}`) {
      return reply.redirect(`https://${canonicalHost}${req.url}`, 301);
    }
  });
  app.setNotFoundHandler((req, reply) => {
    const [pathname, query = ''] = req.url.split('?');
    if (req.method === 'GET' && !pathname.endsWith('/') && (site.pages.has(pathname + '/') || pathname === '/pool-resurfacing-special' || REDIRECTS[pathname + '/'])) {
      return reply.redirect(pathname + '/' + (query ? '?' + query : ''), 301);
    }
    if (pathname.startsWith('/api/')) return reply.code(404).send({ error: 'not_found' });
    return reply.code(404).type('text/html; charset=utf-8').send(site.notFound);
  });
  app.get('/healthz', async () => ({ ok: true }));

  await app.register(fastifyStatic, {
    root: publicDir,
    prefix: '/',
    index: false,
    wildcard: false,
    cacheControl: false,
    // v11 passes the Fastify reply here.
    setHeaders(reply, file) {
      reply.header('cache-control', /\/img\//.test(file) ? 'public, max-age=604800' : 'public, max-age=300');
    },
  });
  app.get('/vendor/heic2any.js', (req, reply) =>
    reply.header('cache-control', 'public, max-age=2592000, immutable').type('application/javascript')
      .send(fs.createReadStream(path.join(here, '..', 'node_modules', 'heic2any', 'dist', 'heic2any.min.js'))));
  app.get('/admin', (req, reply) => reply.header('cache-control', 'no-store').sendFile('admin.html'));

  // ---------- Public API ----------
  app.get('/api/availability', async () => ({ months: await availabilitySummary(db, today()) }));

  app.get('/api/zip/:zip', async (req, reply) => {
    if (!/^\d{5}$/.test(req.params.zip)) return reply.code(400).send({ error: 'bad_zip' });
    return { inArea: lookupZip(req.params.zip).inArea };
  });

  app.get('/api/calendar/:month', async (req, reply) => {
    const { month } = req.params;
    if (!isPromoMonth(month)) return reply.code(404).send({ error: 'not_found' });
    reply.header('cache-control', 'no-store');
    return { label: monthLabel(month), ...publicView(await loadMonth(db, month, today())) };
  });

  app.post('/api/photos', async (req, reply) => {
    if (!uploadLimit(req.ip)) return reply.code(429).send({ error: 'rate_limited', message: 'Too many uploads. Wait a few minutes.' });
    const buf = req.body;
    if (!Buffer.isBuffer(buf) || buf.length < 1000) return reply.code(400).send({ error: 'bad_image', message: 'That photo could not be read.' });
    if (!(buf[0] === 0xff && buf[1] === 0xd8)) return reply.code(400).send({ error: 'bad_image', message: 'Upload a JPEG photo.' });
    const key = `uploads/${today().slice(0, 7)}/${crypto.randomUUID()}.jpg`;
    await storage.put(key, buf, 'image/jpeg');
    return { key };
  });

  app.get('/p/*', async (req, reply) => {
    const key = req.params['*'];
    const { e, s } = req.query;
    if (!PHOTO_KEY.test(key) || !e || !s || Number(e) < Date.now() / 1000 || !safeEqual(s, hmac(secret, `${key}|${e}`))) {
      return reply.code(403).send('Link expired or invalid.');
    }
    const buf = await storage.get(key);
    if (!buf) return reply.code(404).send('Not found');
    return reply.type('image/jpeg').header('cache-control', 'private, max-age=86400').send(buf);
  });

  function validateLead(b) {
    const errs = [];
    if (!isPromoMonth(b.month)) errs.push('month');
    if (!OPTION_LABELS[b.option]) errs.push('option');
    if (!CONDITION_LABELS[b.condition]) errs.push('condition');
    // Finish and tile are picked after the date, at booking. Pool size comes from the photos.
    const unknown = true, L = null, W = null;
    if (!/^\d{5}$/.test(String(b.zip || ''))) errs.push('zip');
    if (!Array.isArray(b.photos) || b.photos.length < 3 || b.photos.length > 5 || !b.photos.every((k) => PHOTO_KEY.test(k))) errs.push('photos');
    if (String(b.name || '').trim().length < 2) errs.push('name');
    if (String(b.phone || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').length !== 10) errs.push('phone');
    if (!EMAIL.test(String(b.email || '').trim())) errs.push('email');
    if (String(b.address || '').trim().length < 5) errs.push('address');
    return { errs, unknown, L, W };
  }

  const reqMeta = (req, b) => {
    const c = parseCookies(req.headers.cookie);
    return {
      ip: req.ip,
      ua: req.headers['user-agent'] || '',
      fbp: c._fbp || b.fbp || undefined,
      fbc: c._fbc || b.fbc || fbcFromClick(b.utm?.fbclid, b.fbclidAt),
      sourceUrl: typeof b.pageUrl === 'string' ? b.pageUrl.slice(0, 500) : publicUrl + '/',
    };
  };

  // Credit a new lead or estimate request to the referral code in the visitor's
  // cookie (set by /r/CODE), and note it for the owner's email.
  const creditRef = async (req, table, row) => {
    const ref = await creditableCode(db, parseCookies(req.headers.cookie)[REF_COOKIE], row.email).catch(() => null);
    if (!ref) return;
    await db.query(`update ${table} set ref_code = $2 where id = $1`, [row.id, ref.code]);
    row.ref_code = ref.code;
    row.referral = describeRef(ref);
  };
  const withReferral = async (row) => {
    if (!row?.ref_code) return row;
    const ref = (await db.query('select * from ref_codes where code = $1', [row.ref_code])).rows[0];
    return { ...row, referral: describeRef(ref) };
  };

  // Digital business card contact file.
  const cardVcf = vcard(publicUrl);
  app.get(CARD.vcf, async (req, reply) => reply.type('text/vcard; charset=utf-8')
    .header('content-disposition', 'attachment; filename="otis-wellon.vcf"')
    .header('cache-control', 'public, max-age=3600')
    .send(cardVcf));

  // Yard sign and referral links: count the scan, remember the code, open the offer.
  app.get('/r/:code', async (req, reply) => {
    const ref = await recordScan(db, req.params.code).catch(() => null);
    reply.header('cache-control', 'no-store');
    if (!ref) return reply.redirect('/', 302);
    reply.header('set-cookie', `${REF_COOKIE}=${ref.code}; Path=/; SameSite=Lax; Max-Age=${REF_COOKIE_DAYS * 24 * 3600}${secureCookie ? '; Secure' : ''}`);
    return reply.redirect(refTarget(ref), 302);
  });

  app.post('/api/leads', async (req, reply) => {
    const b = req.body || {};
    if (b.company) return { leadId: null, next: 'done' }; // honeypot: bots fill hidden fields
    if (!leadLimit(req.ip)) return reply.code(429).send({ error: 'rate_limited', message: 'Too many requests. Wait a few minutes.' });
    const { errs, unknown, L, W } = validateLead(b);
    if (errs.length) return reply.code(400).send({ error: 'invalid', fields: errs, message: 'Check the highlighted answers.' });

    const zip = lookupZip(b.zip);
    const utm = {};
    for (const k of UTM_KEYS) if (typeof b.utm?.[k] === 'string' && b.utm[k]) utm[k] = b.utm[k].slice(0, 300);
    const m = reqMeta(req, b);
    const token = randomToken();
    const id = crypto.randomUUID();
    const eventId = `lead.${id}`;
    const { rows } = await db.query(
      `insert into leads (id, token, month, option, condition, pool_length, pool_width, pool_size_unknown, zip, county,
        in_service_area, photos, name, phone, email, address, wants_estimate, utm, meta, finish, tile, tile2, spa)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23) returning *`,
      [id, token, b.month, b.option, b.condition, unknown ? null : L, unknown ? null : W, unknown, b.zip, zip.county,
        zip.inArea, JSON.stringify(b.photos), b.name.trim(), b.phone.trim(), b.email.trim().toLowerCase(), b.address.trim(),
        Boolean(b.wantsEstimate) || !zip.inArea, JSON.stringify(utm),
        JSON.stringify({ ip: m.ip, ua: m.ua, fbp: m.fbp, fbc: m.fbc, leadEventId: eventId }),
        null, null, null, b.spa === true],
    );
    const lead = rows[0];
    await creditRef(req, 'leads', lead);

    const photoLinks = lead.photos.map((k) => signPhoto(k, 60 * 24 * 3600));
    const ownerMsg = templates.ownerNewLead(lead, photoLinks, `${publicUrl}/admin#lead-${lead.id}`);
    const tasks = [mailer.send({ to: env.OWNER_EMAIL, ...ownerMsg })];
    if (lead.wants_estimate) tasks.push(mailer.send({ to: lead.email, ...templates.customerLeadReceived(lead) }));
    tasks.push(meta.send({
      eventName: 'Lead', eventId, sourceUrl: m.sourceUrl,
      user: { email: lead.email, phone: lead.phone, name: lead.name, zip: lead.zip, ip: m.ip, ua: m.ua, fbp: m.fbp, fbc: m.fbc, externalId: lead.id },
      customData: { content_name: OPTION_LABELS[lead.option], value: lead.option === 'resurface_tile' ? 5599 : 3999, currency: 'USD' },
    }));
    await Promise.allSettled(tasks);

    const next = !lead.in_service_area ? 'out_of_area' : lead.wants_estimate ? 'estimate' : 'schedule';
    return { leadId: lead.id, token, eventId, next, month: lead.month };
  });

  app.post('/api/bookings', async (req, reply) => {
    if (!bookLimit(req.ip)) return reply.code(429).send({ error: 'rate_limited', message: 'Too many requests. Wait a few minutes.' });
    const b = req.body || {};
    // The finish and tile are picked after the date, and sent with the booking.
    const pre = (await db.query('select option from leads where id = $1', [String(b.leadId || '')]).catch(() => ({ rows: [] }))).rows[0];
    if (pre) {
      const errs = [];
      if (!FINISHES.some((f) => f.key === b.finish)) errs.push('finish');
      if (pre.option === 'resurface_tile' && !TILES.some((t) => t.key === b.tile)) errs.push('tile');
      if (errs.length) return reply.code(400).send({ error: 'invalid', fields: errs, message: 'Pick your finish' + (errs.includes('tile') ? ' and tile' : '') + '.' });
    }
    const booking = await reserveSlot(db, { leadId: b.leadId, token: b.token, date: b.date, today: today() });
    invalidatePage();
    const withTile = pre?.option === 'resurface_tile';
    const lead = (await db.query('update leads set finish = $2, tile = $3, tile2 = $4 where id = $1 returning *', [
      booking.lead_id, b.finish,
      withTile ? b.tile : null,
      withTile && b.tile2 !== b.tile && TILES.some((t) => t.key === b.tile2) ? b.tile2 : null,
    ])).rows[0];
    const m = reqMeta(req, b);
    const eventId = `schedule.${booking.id}`;
    const share = await linkForLead(db, lead, 'pool-special').catch(() => null);
    const forCustomer = share ? { ...lead, referralLink: refUrl(publicUrl, share.code), referralReward: REF_OFFERS['pool-special'].reward } : lead;
    await Promise.allSettled([
      mailer.send({ to: lead.email, ...templates.customerBooked(forCustomer, booking) }),
      mailer.send({ to: env.OWNER_EMAIL, ...templates.ownerBooked(await withReferral(lead), booking, `${publicUrl}/admin#lead-${lead.id}`) }),
      meta.send({
        eventName: 'Schedule', eventId, sourceUrl: m.sourceUrl,
        user: { email: lead.email, phone: lead.phone, name: lead.name, zip: lead.zip, ip: m.ip, ua: m.ua, fbp: m.fbp, fbc: m.fbc, externalId: lead.id },
        customData: { content_name: OPTION_LABELS[lead.option] },
      }),
    ]);
    return {
      booking: { id: booking.id, date: booking.slot_date, prettyDate: prettyDate(booking.slot_date), visitBy: prettyDate(visitBy(booking.slot_date)), status: booking.status, statusLabel: STATUS_LABELS[booking.status] },
      quote: quote(lead),
      eventId,
      icsUrl: `/api/bookings/${booking.id}/ics?token=${encodeURIComponent(b.token)}`,
      googleUrl: googleCalendarUrl({ date: booking.slot_date, address: lead.address }),
    };
  });

  app.get('/api/bookings/:id/ics', async (req, reply) => {
    const { rows } = await db.query(
      `select b.*, l.address from bookings b join leads l on l.id = b.lead_id where b.id = $1 and l.token = $2`,
      [req.params.id, String(req.query.token || '')],
    ).catch(() => ({ rows: [] }));
    if (!rows[0]) return reply.code(404).send('Not found');
    return reply.type('text/calendar; charset=utf-8')
      .header('content-disposition', 'attachment; filename="pool-resurfacing.ics"')
      .send(bookingIcs({ id: rows[0].id, date: rows[0].slot_date, address: rows[0].address }));
  });

  app.post('/api/inquiries', async (req, reply) => {
    const b = req.body || {};
    if (b.company) return { id: null, eventId: null }; // honeypot
    if (!leadLimit(req.ip)) return reply.code(429).send({ error: 'rate_limited', message: 'Too many requests. Wait a few minutes or call us.' });
    const v = validateInquiry(b);
    if (v.errs.length) return reply.code(400).send({ error: 'invalid', fields: v.errs, message: 'Check the highlighted answers.' });
    const zip = lookupZip(b.zip);
    const utm = {};
    for (const k of UTM_KEYS) if (typeof b.utm?.[k] === 'string' && b.utm[k]) utm[k] = b.utm[k].slice(0, 300);
    const m = reqMeta(req, b);
    const id = crypto.randomUUID();
    const eventId = `lead.${id}`;
    const { rows } = await db.query(
      `insert into inquiries (id, service, answers, zip, county, in_service_area, photos, name, phone, email, address, message, contact_pref, utm, meta)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning *`,
      [id, b.service, JSON.stringify(v.answers), b.zip, zip.county, zip.inArea, JSON.stringify(v.photos), b.name.trim(), b.phone.trim(),
        b.email.trim().toLowerCase(), String(b.address || '').trim(), String(b.message || '').trim(), v.contactPref, JSON.stringify(utm),
        JSON.stringify({ ip: m.ip, ua: m.ua, fbp: m.fbp, fbc: m.fbc, leadEventId: eventId, page: m.sourceUrl })],
    );
    const inq = rows[0];
    await creditRef(req, 'inquiries', inq);
    const links = inq.photos.map((k) => signPhoto(k, 60 * 24 * 3600));
    await Promise.allSettled([
      mailer.send({ to: env.OWNER_EMAIL, ...templates.ownerInquiry(inq, links, `${publicUrl}/admin#inq-${inq.id}`) }),
      mailer.send({ to: inq.email, ...templates.customerInquiry(inq) }),
      meta.send({
        eventName: 'Lead', eventId, sourceUrl: m.sourceUrl,
        user: { email: inq.email, phone: inq.phone, name: inq.name, zip: inq.zip, ip: m.ip, ua: m.ua, fbp: m.fbp, fbc: m.fbc, externalId: inq.id },
        customData: { content_name: serviceNames[inq.service], content_category: inq.service },
      }),
    ]);
    return { id: inq.id, eventId };
  });

  // Browser-reported page view, mirrored to the Conversions API. Only ViewContent
  // is accepted here: Lead and Schedule are sent by the server on real submissions.
  app.post('/api/track', async (req, reply) => {
    const b = req.body || {};
    if (b.event !== 'ViewContent' || typeof b.eventId !== 'string' || b.eventId.length > 80) {
      return reply.code(400).send({ error: 'bad_event' });
    }
    const m = reqMeta(req, b);
    meta.send({ eventName: 'ViewContent', eventId: b.eventId, sourceUrl: m.sourceUrl, user: { ip: m.ip, ua: m.ua, fbp: m.fbp, fbc: m.fbc }, customData: { content_name: 'Quartz resurfacing offer' } });
    return { ok: true };
  });

  // ---------- Admin ----------
  const COOKIE = 'adm';
  const isAdmin = (req) => {
    const v = parseCookies(req.headers.cookie)[COOKIE];
    if (!v) return false;
    const [exp, sig] = v.split('.');
    return Number(exp) > Date.now() / 1000 && safeEqual(sig || '', hmac(secret, `admin|${exp}`));
  };
  const loginLimit = limiter(10, 15 * 60 * 1000);

  app.post('/api/admin/login', async (req, reply) => {
    if (!loginLimit(req.ip)) return reply.code(429).send({ error: 'rate_limited', message: 'Too many attempts. Wait 15 minutes.' });
    if (!env.ADMIN_PASSWORD) return reply.code(503).send({ error: 'not_configured', message: 'Set ADMIN_PASSWORD on the server.' });
    if (!safeEqual(String(req.body?.password || ''), env.ADMIN_PASSWORD)) {
      return reply.code(401).send({ error: 'bad_password', message: 'Wrong password.' });
    }
    const exp = Math.floor(Date.now() / 1000) + 14 * 24 * 3600;
    reply.header('set-cookie', `${COOKIE}=${exp}.${hmac(secret, `admin|${exp}`)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${14 * 24 * 3600}${secureCookie ? '; Secure' : ''}`);
    return { ok: true };
  });
  app.post('/api/admin/logout', async (req, reply) => {
    reply.header('set-cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
    return { ok: true };
  });

  app.register(async (admin) => {
    admin.addHook('onRequest', async (req, reply) => {
      reply.header('cache-control', 'no-store');
      if (!isAdmin(req)) return reply.code(401).send({ error: 'unauthorized' });
    });

    admin.get('/api/admin/months', async () => {
      const t = today();
      const months = [];
      for (const m of MONTHS) months.push({ ...m, view: await loadMonth(db, m.key, t) });
      return { today: t, months };
    });

    admin.put('/api/admin/months/:month', async (req, reply) => {
      const { month } = req.params;
      if (!isPromoMonth(month)) return reply.code(404).send({ error: 'not_found' });
      const current = await getMonthConfig(db, month);
      const allowed = ['pattern', 'singleDay', 'blockPercent', 'blockSeed', 'weekOverrides', 'shownDates', 'visibleWeeks', 'releaseThreshold', 'releaseOn', 'minLeadDays', 'manualBlocks', 'manualUnblocks'];
      const next = { ...current };
      for (const k of allowed) if (k in (req.body || {})) next[k] = req.body[k];
      if (![0, 1, 2, 3].includes(Number(next.pattern))) return reply.code(400).send({ error: 'bad_pattern' });
      for (const [wk, o] of Object.entries(next.weekOverrides || {})) {
        if (!isIsoDate(wk) || ![0, 1, 2, 3].includes(Number(o?.pattern))) delete next.weekOverrides[wk];
      }
      for (const [wk, d] of Object.entries(next.releaseOn || {})) if (!isIsoDate(wk) || !isIsoDate(d)) delete next.releaseOn[wk];
      const saved = await saveMonthConfig(db, month, next);
      invalidatePage();
      return { config: saved, view: await loadMonth(db, month, today()) };
    });

    // Click a day: blocked days unblock, open days block. Auto-blocked days are
    // unblocked through manualUnblocks so the seeded choice stays stable.
    admin.post('/api/admin/months/:month/toggle', async (req, reply) => {
      const { month } = req.params;
      const date = req.body?.date;
      if (!isPromoMonth(month) || !isIsoDate(date) || !date.startsWith(month)) return reply.code(400).send({ error: 'bad_date' });
      const cfg = await getMonthConfig(db, month);
      const view = await loadMonth(db, month, today());
      const day = view.weeks.flatMap((w) => w.days).find((d) => d.date === date);
      if (!day?.slot) return reply.code(400).send({ error: 'not_a_slot', message: 'That day is not in the weekly pattern.' });
      const blocks = new Set(cfg.manualBlocks);
      const unblocks = new Set(cfg.manualUnblocks);
      if (day.blocked) {
        blocks.delete(date);
        if (day.autoBlocked) unblocks.add(date);
      } else if (unblocks.has(date)) {
        unblocks.delete(date);
      } else {
        blocks.add(date);
      }
      await saveMonthConfig(db, month, { ...cfg, manualBlocks: [...blocks], manualUnblocks: [...unblocks] });
      invalidatePage();
      return { view: await loadMonth(db, month, today()) };
    });

    admin.post('/api/admin/months/:month/reset-release', async (req, reply) => {
      const { month } = req.params;
      if (!isPromoMonth(month)) return reply.code(404).send({ error: 'not_found' });
      const cfg = await getMonthConfig(db, month);
      await saveMonthConfig(db, month, { ...cfg, releasedHighWater: 0 });
      invalidatePage();
      return { view: await loadMonth(db, month, today()) };
    });

    const leadsQuery = `select l.*, b.id as booking_id, b.slot_date, b.status as booking_status, b.reminder_sent_at, b.history
      from leads l left join lateral (
        select * from bookings where lead_id = l.id order by (status <> 'released') desc, created_at desc limit 1
      ) b on true order by l.created_at desc`;

    admin.get('/api/admin/leads', async () => {
      const { rows } = await db.query(leadsQuery);
      return {
        leads: rows.map((r) => ({
          ...r,
          token: undefined,
          answers: answerRows(r),
          photoUrls: r.photos.map((k) => signPhoto(k, 24 * 3600, false)),
          statusLabel: r.booking_status ? STATUS_LABELS[r.booking_status] : null,
          visitBy: r.slot_date && r.booking_status !== 'released' ? prettyDate(visitBy(r.slot_date)) : null,
        })),
      };
    });

    admin.post('/api/admin/leads/:id/notes', async (req) => {
      await db.query('update leads set admin_notes = $2 where id = $1', [req.params.id, String(req.body?.notes || '').slice(0, 5000)]);
      return { ok: true };
    });

    admin.post('/api/admin/bookings/:id', async (req) => {
      const { action, date, notify = true } = req.body || {};
      const before = (await db.query('select status from bookings where id = $1', [req.params.id])).rows[0];
      const booking = await adminUpdateBooking(db, req.params.id, action, { date });
      invalidatePage();
      const lead = (await db.query('select * from leads where id = $1', [booking.lead_id])).rows[0];
      if (notify) {
        if (action === 'confirm' && before?.status !== 'confirmed') await mailer.send({ to: lead.email, ...templates.customerConfirmed(lead, booking) });
        if (action === 'reschedule') await mailer.send({ to: lead.email, ...templates.customerRescheduled(lead, booking) });
      }
      return { booking };
    });

    admin.post('/api/admin/leads/:id/book', async (req) => {
      const booking = await adminBookLead(db, req.params.id, req.body?.date);
      invalidatePage();
      if (req.body?.notify !== false) {
        const lead = (await db.query('select * from leads where id = $1', [booking.lead_id])).rows[0];
        await mailer.send({ to: lead.email, ...templates.customerRescheduled(lead, booking) });
      }
      return { booking };
    });

    admin.get('/api/admin/inquiries', async () => {
      const { rows } = await db.query('select * from inquiries order by created_at desc');
      return {
        statuses: INQUIRY_STATUSES,
        services: serviceNames,
        inquiries: rows.map((r) => ({ ...r, rows: inquiryRows(r), photoUrls: r.photos.map((k) => signPhoto(k, 24 * 3600, false)) })),
      };
    });

    admin.post('/api/admin/inquiries/:id', async (req, reply) => {
      const { status, notes } = req.body || {};
      if (status !== undefined && !INQUIRY_STATUSES.includes(status)) return reply.code(400).send({ error: 'bad_status' });
      const { rows } = await db.query(
        `update inquiries set status = coalesce($2, status), admin_notes = coalesce($3, admin_notes) where id = $1 returning id, status, admin_notes`,
        [req.params.id, status ?? null, notes === undefined ? null : String(notes).slice(0, 5000)],
      );
      if (!rows[0]) return reply.code(404).send({ error: 'not_found' });
      return rows[0];
    });

    admin.get('/api/admin/inquiries.csv', async (req, reply) => {
      const { rows } = await db.query('select * from inquiries order by created_at desc');
      const lines = [['created_at', 'service', 'status', 'answers', ...['name', 'phone', 'email', 'address', 'zip', 'county', 'in_service_area', 'contact_pref', 'message'], 'ref_code', 'ref_reward_paid_at', ...UTM_KEYS, 'photo_links', 'admin_notes'].join(',')];
      for (const r of rows) {
        const answers = inquiryRows(r).slice(1).filter(([k]) => !['ZIP', 'Name', 'Phone', 'Email', 'Address', 'Contact by', 'Message', 'UTM'].includes(k)).map(([k, v]) => `${k}: ${v}`).join(' | ');
        const rec = { ...r, ...r.utm, service: serviceNames[r.service] || r.service, answers, photo_links: r.photos.map((k) => signPhoto(k, 30 * 24 * 3600)).join(' ') };
        lines.push([rec.created_at, rec.service, rec.status, rec.answers, rec.name, rec.phone, rec.email, rec.address, rec.zip, rec.county, rec.in_service_area, rec.contact_pref, rec.message, rec.ref_code, rec.ref_reward_paid_at,
          ...UTM_KEYS.map((k) => rec[k]), rec.photo_links, rec.admin_notes].map(csvCell).join(','));
      }
      return reply.type('text/csv; charset=utf-8').header('content-disposition', `attachment; filename="inquiries-${today()}.csv"`).send(lines.join('\r\n'));
    });

    // ---------- Referrals and yard signs ----------
    admin.get('/api/admin/refs', async () => {
      const { rows: codes } = await db.query(
        `select c.*,
           (select count(*) from leads l where l.ref_code = c.code)::int
             + (select count(*) from inquiries i where i.ref_code = c.code)::int as leads,
           (select count(*) from leads l join bookings b on b.lead_id = l.id and b.status <> 'released' where l.ref_code = c.code)::int
             + (select count(*) from inquiries i where i.ref_code = c.code and i.status = 'won')::int as won
         from ref_codes c order by c.created_at desc`,
      );
      const { rows: referred } = await db.query(
        `select 'lead' as type, l.id, l.created_at, l.name, l.phone, 'pool-special' as offer, l.ref_code, l.ref_reward_paid_at,
                coalesce(b.status, case when l.wants_estimate then 'estimate' else 'no date' end) as status, b.slot_date
           from leads l left join bookings b on b.lead_id = l.id and b.status <> 'released' where l.ref_code is not null
         union all
         select 'inquiry', i.id, i.created_at, i.name, i.phone, i.service, i.ref_code, i.ref_reward_paid_at, i.status, null
           from inquiries i where i.ref_code is not null
         order by created_at desc`,
      );
      return {
        offers: Object.entries(REF_OFFERS).filter(([, o]) => !o.retired).map(([key, o]) => ({ key, name: o.name, reward: o.reward })),
        codes: codes.map((c) => ({ ...c, url: refUrl(publicUrl, c.code), describe: describeRef(c) })),
        referred,
      };
    });

    admin.post('/api/admin/refs', async (req) => ({ code: await createRefCode(db, req.body || {}) }));

    admin.post('/api/admin/refs/:code', async (req, reply) => {
      const code = await updateRefCode(db, req.params.code, req.body || {});
      if (!code) return reply.code(404).send({ error: 'not_found' });
      return { code };
    });

    admin.get('/api/admin/refs/:code/sign.pdf', async (req, reply) => {
      const r = (await db.query('select * from ref_codes where code = $1', [normalizeCode(req.params.code)])).rows[0];
      if (!r) return reply.code(404).send({ error: 'not_found' });
      const pdf = await signPdf(r, publicUrl);
      return reply.type('application/pdf')
        .header('content-disposition', `attachment; filename="yard-sign-${r.offer}-${r.code}.pdf"`)
        .send(pdf);
    });

    admin.get('/api/admin/refs/:code/qr.svg', async (req, reply) => {
      const r = (await db.query('select * from ref_codes where code = $1', [normalizeCode(req.params.code)])).rows[0];
      if (!r) return reply.code(404).send({ error: 'not_found' });
      return reply.type('image/svg+xml')
        .header('content-disposition', `attachment; filename="qr-${r.code}.svg"`)
        .send(await qrSvg(refUrl(publicUrl, r.code)));
    });

    // Mark the referrer's reward as paid (or undo it) for a referred lead or request.
    admin.post('/api/admin/referred/:type/:id', async (req, reply) => {
      const table = req.params.type === 'lead' ? 'leads' : req.params.type === 'inquiry' ? 'inquiries' : null;
      if (!table) return reply.code(400).send({ error: 'bad_type' });
      const { rows } = await db.query(
        `update ${table} set ref_reward_paid_at = case when $2 then now() else null end where id = $1 and ref_code is not null returning id, ref_reward_paid_at`,
        [req.params.id, req.body?.paid === true],
      );
      if (!rows[0]) return reply.code(404).send({ error: 'not_found' });
      return rows[0];
    });

    admin.get('/api/admin/export.csv', async (req, reply) => {
      const { rows } = await db.query(leadsQuery);
      const cols = ['created_at', 'name', 'phone', 'email', 'address', 'zip', 'county', 'in_service_area', 'month', 'option', 'condition',
        'price', 'spa', 'wants_estimate', 'finish', 'tile', 'tile2', 'slot_date', 'visit_by', 'booking_status', 'ref_code', 'ref_reward_paid_at', ...UTM_KEYS, 'photo_links', 'admin_notes'];
      const cell = csvCell;
      const lines = [cols.join(',')];
      for (const r of rows) {
        const rec = { ...r, ...r.utm, finish: finishName(r.finish), tile: tileName(r.tile, '', true), tile2: tileName(r.tile2, '', true), price: quoteText(r), visit_by: r.slot_date && r.booking_status !== 'released' ? visitBy(r.slot_date) : '', photo_links: r.photos.map((k) => signPhoto(k, 30 * 24 * 3600)).join(' ') };
        lines.push(cols.map((c) => cell(rec[c])).join(','));
      }
      return reply.type('text/csv; charset=utf-8')
        .header('content-disposition', `attachment; filename="pool-leads-${today()}.csv"`)
        .send(lines.join('\r\n'));
    });
  });

  return app;
}
