import crypto from 'node:crypto';
import { SITE } from '../config/site.js';

export const todayIn = (tz = SITE.timezone, now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

export const randomToken = (bytes = 24) => crypto.randomBytes(bytes).toString('hex');

export function hmac(secret, value) {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

export function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function prettyDate(iso) {
  return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
}

export const escapeHtml = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const OPTION_LABELS = {
  resurface: 'Quartz resurfacing ($3,999)',
  resurface_tile: 'Quartz resurfacing plus new tile ($5,599)',
};
export const CONDITION_LABELS = {
  stains: 'Stains or rough surface',
  chipping: 'Chipping or delamination',
  bare: 'Bare spots',
  unsure: 'Not sure',
};
export const STATUS_LABELS = {
  reserved: 'Reserved, pending photo review',
  confirmed: 'Confirmed',
  released: 'Released',
};
