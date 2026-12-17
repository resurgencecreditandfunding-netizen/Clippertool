// Estimate requests from the service funnels and the contact form.
import { serviceBySlug, SERVICES } from '../config/services.js';
import { PHOTO_KEY } from './storage.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const INQUIRY_STATUSES = ['new', 'contacted', 'quoted', 'won', 'lost'];

export function validateInquiry(b) {
  const errs = [];
  const svc = serviceBySlug(b.service);
  if (!svc) return { errs: ['service'] };
  const fields = svc.form ? svc.form.fields : svc.fields;
  const photos = svc.form ? svc.form.photos : svc.photos;
  const answers = {};
  for (const f of fields) {
    const allowed = f.options.map(([v]) => v);
    const v = b.answers?.[f.id];
    if (f.type === 'multi') {
      if (!Array.isArray(v) || !v.length || !v.every((x) => allowed.includes(x))) errs.push(f.id);
      else answers[f.id] = [...new Set(v)];
    } else if (!allowed.includes(v)) errs.push(f.id);
    else answers[f.id] = v;
  }
  if (!/^\d{5}$/.test(String(b.zip || ''))) errs.push('zip');
  const ph = Array.isArray(b.photos) ? b.photos : [];
  if (ph.length < photos.min || ph.length > photos.max || !ph.every((k) => PHOTO_KEY.test(k))) errs.push('photos');
  if (String(b.name || '').trim().length < 2) errs.push('name');
  if (String(b.phone || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').length !== 10) errs.push('phone');
  if (!EMAIL.test(String(b.email || '').trim())) errs.push('email');
  const addressRequired = b.service !== 'general';
  if (addressRequired && String(b.address || '').trim().length < 5) errs.push('address');
  if (String(b.message || '').length > 2000) errs.push('message');
  const contactPref = ['call', 'email'].includes(b.contactPref) ? b.contactPref : 'call';
  return { errs, svc, answers, photos: ph, contactPref };
}

// [label, value] rows for emails, admin and CSV.
export function inquiryRows(inq) {
  const svc = serviceBySlug(inq.service);
  const fields = svc ? (svc.form ? svc.form.fields : svc.fields) : [];
  const label = (f, v) => f.options.find(([x]) => x === v)?.[1] || v;
  const rows = [['Service', svc?.name || inq.service]];
  for (const f of fields) {
    const v = inq.answers?.[f.id];
    if (v === undefined) continue;
    rows.push([f.label, Array.isArray(v) ? v.map((x) => label(f, x)).join(', ') : label(f, v)]);
  }
  rows.push(
    ['ZIP', `${inq.zip}${inq.county ? ` (${inq.county} County)` : ''}${inq.in_service_area ? '' : ' OUTSIDE SERVICE AREA'}`],
    ['Name', inq.name], ['Phone', inq.phone], ['Email', inq.email], ['Address', inq.address || ''],
    ['Contact by', inq.contact_pref], ['Message', inq.message || ''],
    ...(inq.referral ? [['Referred by', inq.referral]] : []),
    ['UTM', Object.entries(inq.utm || {}).map(([k, v]) => `${k}=${v}`).join(', ') || 'none'],
  );
  return rows;
}

export const serviceNames = Object.fromEntries([...SERVICES.map((s) => [s.slug, s.name]), ['general', 'General inquiry']]);
