import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, makeApp, fakeJpeg } from './helpers.js';
import { SERVICES } from '../config/services.js';
import { REF_OFFERS } from '../config/referrals.js';

let db; let ctx;
before(async () => { db = await freshDb(); });
after(async () => { await ctx?.app.close(); await db.end(); });
beforeEach(async () => {
  await db.query('truncate bookings, leads, inquiries, ref_codes, settings cascade');
  if (ctx) await ctx.app.close();
  ctx = await makeApp(db, { POOL_SPECIAL: 'on' });
});

const json = (res) => JSON.parse(res.payload);
const login = async () => {
  const res = await ctx.app.inject({ method: 'POST', url: '/api/admin/login', payload: { password: 'pw-test' } });
  return res.headers['set-cookie'].split(';')[0];
};
async function photos(n) {
  const keys = [];
  for (let i = 0; i < n; i += 1) {
    keys.push(json(await ctx.app.inject({ method: 'POST', url: '/api/photos', headers: { 'content-type': 'image/jpeg' }, payload: fakeJpeg() })).key);
  }
  return keys;
}
async function newCode(auth, over = {}) {
  const r = await ctx.app.inject({ method: 'POST', url: '/api/admin/refs', headers: { cookie: auth }, payload: {
    kind: 'sign', offer: 'land-clearing', label: '12 Palm Dr, Deltona', referrerName: 'Ann Lee', referrerEmail: 'Ann@Example.com', referrerPhone: '386 555 0100', ...over,
  } });
  assert.equal(r.statusCode, 200, r.payload);
  return json(r).code;
}
const leadBody = (p, over = {}) => ({
  month: '2027-03', option: 'resurface', condition: 'chipping', spa: false, zip: '32789', photos: p, name: 'Jo Park',
  phone: '(407) 555-0111', email: 'jo@example.com', address: '9 Lake Ave, Winter Park', wantsEstimate: false, utm: {}, ...over,
});

test('a sign scan counts, sets the cookie and opens the offer with tracking', async () => {
  const auth = await login();
  const c = await newCode(auth);
  assert.match(c.code, /^[A-HJ-NP-Z2-9]{6}$/);
  const r = await ctx.app.inject(`/r/${c.code.toLowerCase()}`);
  assert.equal(r.statusCode, 302);
  assert.equal(r.headers.location, `/land-clearing/?utm_source=yard_sign&utm_medium=qr&utm_campaign=land-clearing&utm_content=${c.code}`);
  assert.match(r.headers['set-cookie'], new RegExp(`^ref=${c.code}; Path=/; SameSite=Lax; Max-Age=5184000`));
  assert.equal((await db.query('select scans from ref_codes where code = $1', [c.code])).rows[0].scans, 1);

  assert.equal((await ctx.app.inject('/r/ZZZZZZ')).headers.location, '/');
  await ctx.app.inject({ method: 'POST', url: `/api/admin/refs/${c.code}`, headers: { cookie: auth }, payload: { active: false } });
  assert.equal((await ctx.app.inject(`/r/${c.code}`)).headers.location, '/', 'a turned-off sign goes to the home page');
});

test('leads and estimate requests are credited to the code; the owner email names it', async () => {
  const auth = await login();
  const c = await newCode(auth);
  const cookie = `ref=${c.code}`;
  const r = await ctx.app.inject({ method: 'POST', url: '/api/leads', headers: { cookie }, payload: leadBody(await photos(3)) });
  assert.equal(r.statusCode, 200, r.payload);
  assert.equal((await db.query('select ref_code from leads')).rows[0].ref_code, c.code);
  const owner = ctx.mailer.outbox.find((m) => m.to === 'owner@example.com');
  assert.match(owner.text, new RegExp(`Referred by: Yard sign ${c.code} \\(Ann Lee, 12 Palm Dr, Deltona\\)`));

  // The homeowner on the sign cannot refer themselves.
  await ctx.app.inject({ method: 'POST', url: '/api/leads', headers: { cookie }, payload: leadBody(await photos(3), { email: 'ann@example.com' }) });
  assert.equal((await db.query(`select ref_code from leads where email = 'ann@example.com'`)).rows[0].ref_code, null);

  const concrete = await newCode(auth, { offer: 'concrete', referrerEmail: '' });
  const s = SERVICES.find((x) => x.slug === 'concrete');
  const answers = Object.fromEntries(s.form.fields.map((f) => [f.id, f.type === 'multi' ? [f.options[0][0]] : f.options[0][0]]));
  const q = await ctx.app.inject({ method: 'POST', url: '/api/inquiries', headers: { cookie: `ref=${concrete.code}` }, payload: {
    service: 'concrete', answers, zip: '32771', photos: await photos(1), name: 'Sam Rivera', phone: '321 555 0101', email: 'sam@example.com', address: '1 Oak St, Sanford', contactPref: 'text', utm: {},
  } });
  assert.equal(q.statusCode, 200, q.payload);
  assert.equal((await db.query('select ref_code from inquiries')).rows[0].ref_code, concrete.code);

  const list = json(await ctx.app.inject({ url: '/api/admin/refs', headers: { cookie: auth } }));
  assert.equal(list.referred.length, 2);
  assert.equal(list.codes.find((x) => x.code === c.code).leads, 1);
  const inq = list.referred.find((x) => x.type === 'inquiry');
  const paid = await ctx.app.inject({ method: 'POST', url: `/api/admin/referred/inquiry/${inq.id}`, headers: { cookie: auth }, payload: { paid: true } });
  assert.ok(json(paid).ref_reward_paid_at);
});

test('yard sign PDF and QR code download for the admin only', async () => {
  const auth = await login();
  const c = await newCode(auth);
  assert.equal((await ctx.app.inject(`/api/admin/refs/${c.code}/sign.pdf`)).statusCode, 401);
  const pdf = await ctx.app.inject({ url: `/api/admin/refs/${c.code}/sign.pdf`, headers: { cookie: auth } });
  assert.equal(pdf.statusCode, 200);
  assert.equal(pdf.headers['content-type'], 'application/pdf');
  assert.equal(pdf.rawPayload.subarray(0, 5).toString(), '%PDF-');
  const qr = await ctx.app.inject({ url: `/api/admin/refs/${c.code}/qr.svg`, headers: { cookie: auth } });
  assert.match(qr.payload, /^<svg/);
});

test('booked customers get a share link only once a reward amount is set', async () => {
  const book = async (email) => {
    const lead = json(await ctx.app.inject({ method: 'POST', url: '/api/leads', payload: leadBody(await photos(3), { email }) }));
    const cal = json(await ctx.app.inject('/api/calendar/2027-03'));
    const date = cal.weeks.flatMap((w) => w.days).find((d) => d.status === 'open').date;
    const r = await ctx.app.inject({ method: 'POST', url: '/api/bookings', payload: { leadId: lead.leadId, token: lead.token, date, finish: 'fg-sky-blue' } });
    assert.equal(r.statusCode, 200, r.payload);
    return ctx.mailer.outbox.filter((m) => m.to === email).at(-1);
  };
  const before = REF_OFFERS['pool-special'].reward;
  REF_OFFERS['pool-special'].reward = null;
  try {
    assert.doesNotMatch((await book('a@example.com')).text, /Share this link/);
    REF_OFFERS['pool-special'].reward = 250;
    const mail = await book('b@example.com');
    assert.match(mail.text, /Share this link with a neighbor: https:\/\/pool\.example\.com\/r\/[A-HJ-NP-Z2-9]{6}/);
    assert.match(mail.text, /we send you \$250/);
    const link = (await db.query(`select * from ref_codes where kind = 'link'`)).rows[0];
    assert.equal(link.referrer_email, 'b@example.com');
  } finally {
    REF_OFFERS['pool-special'].reward = before;
  }
});

test('digital business card: page, contact file and share preview', async () => {
  const page = await ctx.app.inject('/card/');
  assert.equal(page.statusCode, 200);
  assert.match(page.payload, /<h1>Your lot cleared/);
  assert.doesNotMatch(page.payload, /pool-resurfacing-special|quartz/i, 'no pool offer on the card');
  assert.doesNotMatch(page.payload, /<img/, 'no photo on the card');
  assert.match(page.payload, /No surprise bill/);
  assert.match(page.payload, /href="tel:\+13213040312"/);
  assert.match(page.payload, /href="sms:\+13213040312"/);
  assert.match(page.payload, /noindex/);
  assert.match(page.payload, /og:image" content="https:\/\/pool\.example\.com\/img\/card-og\.jpg"/);
  assert.match(page.payload, /<svg[^>]+aria-label="QR code for this card"/);
  assert.ok(!/—/.test(page.payload), 'no em dashes');
  assert.equal((await ctx.app.inject('/card')).headers.location, '/card/');
  assert.doesNotMatch((await ctx.app.inject('/sitemap.xml')).payload, /\/card\//);

  const vcf = await ctx.app.inject('/card/otis-wellon.vcf');
  assert.equal(vcf.statusCode, 200);
  assert.match(vcf.headers['content-type'], /^text\/vcard/);
  const t = vcf.payload;
  assert.match(t, /^BEGIN:VCARD\r\nVERSION:3\.0\r\n/);
  assert.match(t, /\r\nFN:Otis Wellon\r\n/);
  assert.match(t, /\r\nTEL;TYPE=WORK,VOICE,CELL:\+13213040312\r\n/);
  assert.match(t, /\r\nEMAIL;TYPE=INTERNET,WORK:reviveservices23@gmail\.com\r\n/);
  assert.doesNotMatch(t, /PHOTO/);
  assert.ok(t.split('\r\n').every((l) => l.length <= 75), 'lines folded at 75');
  assert.match(t, /END:VCARD\r\n$/);
});
