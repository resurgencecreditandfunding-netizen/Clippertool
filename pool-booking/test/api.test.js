import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, makeApp, fakeJpeg } from './helpers.js';

let db; let ctx;
before(async () => { db = await freshDb(); });
after(async () => { await ctx?.app.close(); await db.end(); });
beforeEach(async () => {
  await db.query('truncate bookings, leads, settings cascade');
  if (ctx) await ctx.app.close();
  ctx = await makeApp(db, { POOL_SPECIAL: 'on' }); // these tests cover the pool booking system, kept behind the switch
});

const json = (res) => JSON.parse(res.payload);

async function uploadPhotos(n = 3) {
  const keys = [];
  for (let i = 0; i < n; i += 1) {
    const res = await ctx.app.inject({ method: 'POST', url: '/api/photos', headers: { 'content-type': 'image/jpeg' }, payload: fakeJpeg() });
    assert.equal(res.statusCode, 200, res.payload);
    keys.push(json(res).key);
  }
  return keys;
}

const leadBody = (photos, over = {}) => ({
  month: '2027-03', option: 'resurface_tile', condition: 'chipping', spa: true,
  zip: '32789', photos, name: 'Jane Q Doe', phone: '(407) 555-0100', email: 'Jane@Example.com', address: '100 Park Ave, Winter Park',
  wantsEstimate: false, utm: { utm_source: 'facebook', utm_campaign: 'q1-resurface', fbclid: 'ABC' }, fbclidAt: 1700000000000,
  pageUrl: 'https://pool.example.com/?utm_source=facebook', ...over,
});

const picks = { finish: 'fg-sky-blue', tile: 'ts-deep-water', tile2: 'ts-atlantico' };

const login = async () => {
  const res = await ctx.app.inject({ method: 'POST', url: '/api/admin/login', payload: { password: 'pw-test' } });
  assert.equal(res.statusCode, 200);
  return res.headers['set-cookie'].split(';')[0];
};

test('landing page renders availability, pixel id and no leftover template tokens', async () => {
  const res = await ctx.app.inject('/pool-resurfacing-special/');
  assert.equal(res.statusCode, 200);
  assert.ok(!res.payload.includes('{{'), 'all tokens replaced');
  assert.match(res.payload, /7 dates open in January/); // 7 shown per month
  assert.match(res.payload, /7 dates open in February/);
  assert.match(res.payload, /7 dates open in March/);
  assert.match(res.payload, /pixelId:"111"/);
  assert.doesNotMatch(res.payload, /License #/);
  assert.ok(!/—/.test(res.payload), 'no em dashes in copy');
});

test('full booking flow: photos, lead, schedule, emails, CAPI dedup ids, ICS', async () => {
  const photos = await uploadPhotos(3);
  const lr = await ctx.app.inject({ method: 'POST', url: '/api/leads', payload: leadBody(photos), headers: { cookie: '_fbp=fb.1.1.222' } });
  assert.equal(lr.statusCode, 200, lr.payload);
  const lead = json(lr);
  assert.equal(lead.next, 'schedule');
  assert.match(lead.eventId, /^lead\./);

  // Owner notified instantly with answers and signed photo links.
  const owner = ctx.mailer.outbox.find((m) => m.to === 'owner@example.com');
  assert.match(owner.subject, /NEW LEAD: Jane Q Doe/);
  assert.match(owner.text, /Quartz resurfacing plus new tile/);
  assert.match(owner.text, /Finish: Picked with the date/);
  assert.match(owner.text, /Spa: Yes/);
  assert.match(owner.text, /Price: \$5,599 \+ \$550 spa = \$6,149/);
  assert.doesNotMatch(owner.text, /Pool size/);
  assert.equal((owner.text.match(/https:\/\/pool\.example\.com\/p\/uploads\//g) || []).length, 3);

  // Lead event: same id the browser uses, hashed user data, fbp/fbc.
  const capiLead = ctx.meta.sent.find((e) => e.event_name === 'Lead');
  assert.equal(capiLead.event_id, lead.eventId);
  assert.equal(capiLead.user_data.fbp, 'fb.1.1.222');
  assert.equal(capiLead.user_data.fbc, 'fb.1.1700000000000.ABC');
  assert.match(capiLead.user_data.em[0], /^[a-f0-9]{64}$/);
  assert.ok(!JSON.stringify(capiLead).includes('Jane@Example.com'));

  // UTM stored with the lead.
  const stored = (await db.query('select utm from leads where id = $1', [lead.leadId])).rows[0];
  assert.equal(stored.utm.utm_campaign, 'q1-resurface');

  const cal = json(await ctx.app.inject('/api/calendar/2027-03'));
  const date = cal.weeks.flatMap((w) => w.days).find((d) => d.status === 'open').date;
  // The finish and tile come with the booking; without them, nothing is reserved.
  const nb = await ctx.app.inject({ method: 'POST', url: '/api/bookings', payload: { leadId: lead.leadId, token: lead.token, date } });
  assert.equal(nb.statusCode, 400);
  assert.deepEqual(json(nb).fields, ['finish', 'tile']);
  const br = await ctx.app.inject({ method: 'POST', url: '/api/bookings', payload: { leadId: lead.leadId, token: lead.token, date, ...picks } });
  assert.equal(br.statusCode, 200, br.payload);
  assert.equal(json(br).quote.total, 6149);
  const booking = json(br);
  assert.equal(booking.booking.statusLabel, 'Reserved, pending photo review');
  assert.equal(ctx.meta.sent.find((e) => e.event_name === 'Schedule').event_id, booking.eventId);
  const cust = ctx.mailer.outbox.find((m) => m.to === 'jane@example.com');
  assert.match(cust.subject, /Your date is reserved/);
  assert.equal(cust.attachments[0].filename, 'pool-resurfacing.ics');
  assert.match(cust.text, /Your pick: Sky Blue with Deep Water tile \(second choice tile: Atlantico\)/);
  assert.match(cust.text, /Your price: \$5,599 \+ \$550 spa = \$6,149\. Due today: \$0\./);
  // Agreement visit deadline: 3 days before the start date, never a Sunday.
  const due = new Date(date + 'T00:00:00Z'); due.setUTCDate(due.getUTCDate() - 3);
  if (due.getUTCDay() === 0) due.setUTCDate(due.getUTCDate() - 1);
  const dueLabel = due.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  assert.ok(cust.text.includes(`on or before ${dueLabel} to measure`), cust.text);
  assert.equal(booking.booking.visitBy, dueLabel);
  const ownerB = ctx.mailer.outbox.find((m) => /DATE RESERVED/.test(m.subject));
  assert.ok(ownerB.text.includes(`Agreement visit due by: ${dueLabel}`));
  assert.match(ownerB.text, /Picked: Sky Blue with Deep Water tile/);
  assert.match(ownerB.text, /Price: \$5,599 \+ \$550 spa = \$6,149/);

  const ics = await ctx.app.inject(booking.icsUrl);
  assert.equal(ics.statusCode, 200);
  assert.match(ics.payload, new RegExp(`DTSTART;VALUE=DATE:${date.replaceAll('-', '')}`));
  assert.equal((await ctx.app.inject(`/api/bookings/${booking.booking.id}/ics?token=nope`)).statusCode, 404);

  // The date now shows as unavailable to the next visitor.
  const cal2 = json(await ctx.app.inject('/api/calendar/2027-03'));
  assert.equal(cal2.weeks.flatMap((w) => w.days).find((d) => d.date === date).status, 'unavailable');
});

test('out-of-area ZIP still captures the lead, but cannot book', async () => {
  assert.equal(json(await ctx.app.inject('/api/zip/33101')).inArea, false);
  assert.equal(json(await ctx.app.inject('/api/zip/32789')).inArea, true);
  const photos = await uploadPhotos(3);
  const lead = json(await ctx.app.inject({ method: 'POST', url: '/api/leads', payload: leadBody(photos, { zip: '33101' }) }));
  assert.equal(lead.next, 'out_of_area');
  assert.match(ctx.mailer.outbox[0].subject, /OUT OF AREA/);
  assert.ok(ctx.mailer.outbox.some((m) => m.to === 'jane@example.com' && /outside our usual service area/.test(m.text)));
  const br = await ctx.app.inject({ method: 'POST', url: '/api/bookings', payload: { leadId: lead.leadId, token: lead.token, date: '2027-03-02', ...picks } });
  assert.equal(br.statusCode, 400);
});

test('estimate request skips the scheduler', async () => {
  const photos = await uploadPhotos(4);
  const lead = json(await ctx.app.inject({ method: 'POST', url: '/api/leads', payload: leadBody(photos, { wantsEstimate: true }) }));
  assert.equal(lead.next, 'estimate');
  assert.match(ctx.mailer.outbox[0].subject, /ESTIMATE REQUEST/);
});

test('validation: photos 3 to 5, contact fields', async () => {
  const two = await uploadPhotos(2);
  let res = await ctx.app.inject({ method: 'POST', url: '/api/leads', payload: leadBody(two) });
  assert.equal(res.statusCode, 400);
  assert.deepEqual(json(res).fields, ['photos']);
  const three = await uploadPhotos(3);
  res = await ctx.app.inject({ method: 'POST', url: '/api/leads', payload: leadBody(three, { phone: '123', email: 'x' }) });
  assert.deepEqual(json(res).fields.sort(), ['email', 'phone']);
  res = await ctx.app.inject({ method: 'POST', url: '/api/leads', payload: leadBody(three, { option: 'resurface' }) });
  assert.equal(res.statusCode, 200, 'no measurements or picks needed to send details');
  res = await ctx.app.inject({ method: 'POST', url: '/api/leads', payload: leadBody(['uploads/../../etc/passwd', ...three]) });
  assert.equal(res.statusCode, 400);
  res = await ctx.app.inject({ method: 'POST', url: '/api/photos', headers: { 'content-type': 'image/jpeg' }, payload: Buffer.alloc(3000, 1) });
  assert.equal(res.statusCode, 400, 'non-JPEG rejected');
});

test('honeypot submissions are dropped silently', async () => {
  const photos = await uploadPhotos(3);
  const res = await ctx.app.inject({ method: 'POST', url: '/api/leads', payload: leadBody(photos, { company: 'Spam Inc' }) });
  assert.equal(res.statusCode, 200);
  assert.equal((await db.query('select count(*)::int n from leads')).rows[0].n, 0);
  assert.equal(ctx.meta.sent.filter((e) => e.event_name === 'Lead').length, 0);
});

test('Lead is never fired from the page-view endpoint', async () => {
  const bad = await ctx.app.inject({ method: 'POST', url: '/api/track', payload: { event: 'Lead', eventId: 'x' } });
  assert.equal(bad.statusCode, 400);
  const ok = await ctx.app.inject({ method: 'POST', url: '/api/track', payload: { event: 'ViewContent', eventId: 'vc.1' } });
  assert.equal(ok.statusCode, 200);
  assert.deepEqual(ctx.meta.sent.map((e) => e.event_name), ['ViewContent']);
  assert.equal(ctx.meta.sent[0].event_id, 'vc.1');
});

test('signed photo links work and tampered ones fail', async () => {
  const photos = await uploadPhotos(3);
  await ctx.app.inject({ method: 'POST', url: '/api/leads', payload: leadBody(photos) });
  const link = ctx.mailer.outbox[0].text.match(/https:\/\/pool\.example\.com(\/p\/\S+)/)[1];
  const ok = await ctx.app.inject(link);
  assert.equal(ok.statusCode, 200);
  assert.equal(ok.headers['content-type'], 'image/jpeg');
  assert.equal((await ctx.app.inject(link.replace(/s=[^&]+/, 's=bad'))).statusCode, 403);
  assert.equal((await ctx.app.inject(`/p/${photos[0]}`)).statusCode, 403);
});

test('admin requires login; settings, toggle, bookings, CSV', async () => {
  assert.equal((await ctx.app.inject('/api/admin/months')).statusCode, 401);
  assert.equal((await ctx.app.inject({ method: 'POST', url: '/api/admin/login', payload: { password: 'nope' } })).statusCode, 401);
  const cookie = await login();
  const auth = { cookie };

  // Save January with 40% blocking and 1 visible week.
  let res = await ctx.app.inject({ method: 'PUT', url: '/api/admin/months/2027-01', headers: auth, payload: { pattern: 3, blockPercent: 40, visibleWeeks: 1 } });
  assert.equal(res.statusCode, 200, res.payload);
  const view = json(res).view;
  assert.equal(view.config.blockPercent, 40);
  const pattern = view.weeks.flatMap((w) => w.days).filter((d) => d.slot);
  assert.equal(pattern.filter((d) => d.autoBlocked).length, Math.round(0.4 * pattern.length));

  // Toggle an auto-blocked day open, then closed again.
  const auto = pattern.find((d) => d.autoBlocked && !d.manualBlocked).date;
  res = await ctx.app.inject({ method: 'POST', url: '/api/admin/months/2027-01/toggle', headers: auth, payload: { date: auto } });
  let day = json(res).view.weeks.flatMap((w) => w.days).find((d) => d.date === auto);
  assert.equal(day.blocked, false);
  assert.equal(day.manualUnblocked, true);
  res = await ctx.app.inject({ method: 'POST', url: '/api/admin/months/2027-01/toggle', headers: auth, payload: { date: auto } });
  day = json(res).view.weeks.flatMap((w) => w.days).find((d) => d.date === auto);
  assert.equal(day.blocked, true);

  // Lead + booking, then admin confirm and release.
  const photos = await uploadPhotos(3);
  const lead = json(await ctx.app.inject({ method: 'POST', url: '/api/leads', payload: leadBody(photos) }));
  const b = json(await ctx.app.inject({ method: 'POST', url: '/api/bookings', payload: { leadId: lead.leadId, token: lead.token, date: '2027-03-02', ...picks } }));
  res = await ctx.app.inject({ method: 'POST', url: `/api/admin/bookings/${b.booking.id}`, headers: auth, payload: { action: 'confirm' } });
  assert.equal(json(res).booking.status, 'confirmed');
  assert.ok(ctx.mailer.outbox.some((m) => /confirmed/.test(m.subject)));

  const leads = json(await ctx.app.inject({ url: '/api/admin/leads', headers: auth })).leads;
  assert.equal(leads[0].statusLabel, 'Confirmed');
  assert.equal(leads[0].photoUrls.length, 3);
  assert.equal(leads[0].token, undefined, 'booking token is not exposed');

  res = await ctx.app.inject({ method: 'POST', url: `/api/admin/bookings/${b.booking.id}`, headers: auth, payload: { action: 'release' } });
  assert.equal(json(res).booking.status, 'released');

  const csv = await ctx.app.inject({ url: '/api/admin/export.csv', headers: auth });
  assert.equal(csv.statusCode, 200);
  assert.match(csv.headers['content-type'], /text\/csv/);
  const [header, row] = csv.payload.split('\r\n');
  assert.match(header, /utm_campaign/);
  assert.match(row, /Jane Q Doe/);
  assert.match(row, /q1-resurface/);
});

test('CSV export neutralizes spreadsheet formulas', async () => {
  const photos = await uploadPhotos(3);
  await ctx.app.inject({ method: 'POST', url: '/api/leads', payload: leadBody(photos, { name: '=HYPERLINK("x")' }) });
  const csv = await ctx.app.inject({ url: '/api/admin/export.csv', headers: { cookie: await login() } });
  assert.match(csv.payload, /"'=HYPERLINK\(""x""\)"/);
});
