import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, insertLead, TODAY } from './helpers.js';
import {
  reserveSlot, adminUpdateBooking, adminBookLead, loadMonth, saveMonthConfig, getMonthConfig, BookingError,
} from '../src/calendar.js';
import { sendReminders, sendOwnerReminders } from '../src/reminders.js';
import { createMailer } from '../src/mail.js';

let db;
before(async () => { db = await freshDb(); });
after(async () => { await db.end(); });
beforeEach(async () => { await db.query('truncate bookings, leads, settings cascade'); });

const reserve = (lead, date, today = TODAY) => reserveSlot(db, { leadId: lead.id, token: lead.token, date, today });
const rejects = (p, code) => assert.rejects(p, (e) => e instanceof BookingError && e.code === code);

test('reserving an open date creates a pending booking', async () => {
  const lead = await insertLead(db);
  const b = await reserve(lead, '2027-03-02');
  assert.equal(b.status, 'reserved');
  assert.equal(b.slot_date, '2027-03-02');
});

test('second customer cannot take a booked date', async () => {
  await reserve(await insertLead(db), '2027-03-02');
  await rejects(reserve(await insertLead(db), '2027-03-02'), 'unavailable');
});

test('20 simultaneous requests for one date produce exactly one booking', async () => {
  const leads = await Promise.all(Array.from({ length: 20 }, () => insertLead(db)));
  const results = await Promise.allSettled(leads.map((l) => reserve(l, '2027-03-04')));
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  assert.ok(results.filter((r) => r.status === 'rejected').every((r) => r.reason.code === 'unavailable'));
  const { rows } = await db.query(`select count(*)::int n from bookings where slot_date = '2027-03-04' and status <> 'released'`);
  assert.equal(rows[0].n, 1);
});

test('database rejects a double booking even without the app check', async () => {
  const a = await insertLead(db);
  const b = await insertLead(db);
  await db.query(`insert into bookings (lead_id, slot_date, status) values ($1, '2027-03-09', 'reserved')`, [a.id]);
  await assert.rejects(db.query(`insert into bookings (lead_id, slot_date, status) values ($1, '2027-03-09', 'reserved')`, [b.id]), /bookings_one_per_slot/);
});

test('blocked, unreleased, non-pattern and too-soon dates are refused', async () => {
  await saveMonthConfig(db, '2027-03', { ...(await getMonthConfig(db, '2027-03')), manualBlocks: ['2027-03-02'] });
  const lead = await insertLead(db);
  await rejects(reserve(lead, '2027-03-02'), 'unavailable'); // blocked
  await rejects(reserve(lead, '2027-03-30'), 'unavailable'); // not released yet
  await rejects(reserve(lead, '2027-03-03'), 'unavailable'); // Wednesday: not a Tue/Thu slot
  await rejects(reserve(lead, '2027-03-02', '2027-03-01'), 'unavailable');
  await rejects(reserve(lead, '2027-04-06'), 'bad_month');
  await rejects(reserveSlot(db, { leadId: lead.id, token: 'wrong', date: '2027-03-04', today: TODAY }), 'no_lead');
});

test('a lead holds at most one active booking', async () => {
  const lead = await insertLead(db);
  await reserve(lead, '2027-03-02');
  const again = await reserve(lead, '2027-03-02');
  assert.equal(again.slot_date, '2027-03-02', 'repeat request for the same date is idempotent');
  await rejects(reserve(lead, '2027-03-04'), 'already_booked');
});

test('out-of-area leads cannot book online', async () => {
  await rejects(reserve(await insertLead(db, { inArea: false }), '2027-03-02'), 'out_of_area');
});

test('releasing a booking reopens the slot, unless the day is blocked', async () => {
  const a = await reserve(await insertLead(db), '2027-03-02');
  await adminUpdateBooking(db, a.id, 'release');
  let v = await loadMonth(db, '2027-03', TODAY);
  assert.ok(v.openDates.includes('2027-03-02'));

  const b = await reserve(await insertLead(db), '2027-03-02');
  await saveMonthConfig(db, '2027-03', { ...(await getMonthConfig(db, '2027-03')), manualBlocks: ['2027-03-02'] });
  await adminUpdateBooking(db, b.id, 'release');
  v = await loadMonth(db, '2027-03', TODAY);
  assert.ok(!v.openDates.includes('2027-03-02'));
});

test('confirm and reschedule; reschedule cannot collide', async () => {
  const a = await reserve(await insertLead(db), '2027-03-02');
  await reserve(await insertLead(db), '2027-03-04');
  const c = await adminUpdateBooking(db, a.id, 'confirm');
  assert.equal(c.status, 'confirmed');
  await rejects(adminUpdateBooking(db, a.id, 'reschedule', { date: '2027-03-04' }), 'unavailable');
  const moved = await adminUpdateBooking(db, a.id, 'reschedule', { date: '2027-03-11' });
  assert.equal(moved.slot_date, '2027-03-11');
  assert.equal(moved.status, 'confirmed');
  assert.equal(moved.history.length, 3);
});

test('admin can book a date for an estimate lead', async () => {
  const lead = await insertLead(db);
  const b = await adminBookLead(db, lead.id, '2027-03-16');
  assert.equal(b.status, 'confirmed');
  await rejects(adminBookLead(db, lead.id, '2027-03-18'), 'already_booked');
  await rejects(adminBookLead(db, (await insertLead(db)).id, '2027-03-16'), 'unavailable');
});

test('weeks opened by the threshold stay open after a release', async () => {
  await saveMonthConfig(db, '2027-03', { ...(await getMonthConfig(db, '2027-03')), shownDates: 0 });
  const leads = await Promise.all([1, 2, 3].map(() => insertLead(db)));
  const v0 = await loadMonth(db, '2027-03', TODAY);
  assert.equal(v0.releasedWeeks, 2);
  const booked = [];
  for (let i = 0; i < 3; i += 1) booked.push(await reserve(leads[i], v0.openDates[i]));
  assert.equal((await loadMonth(db, '2027-03', TODAY)).releasedWeeks, 3);
  for (const b of booked) await adminUpdateBooking(db, b.id, 'release');
  assert.equal((await loadMonth(db, '2027-03', TODAY)).releasedWeeks, 3);
  assert.equal((await getMonthConfig(db, '2027-03')).releasedHighWater, 3);
});

test('48-hour reminder is sent once, only for active bookings', async () => {
  const mailer = createMailer({}, { log: { info() {} } });
  const a = await reserve(await insertLead(db), '2027-03-04');
  const b = await reserve(await insertLead(db), '2027-03-09');
  await adminUpdateBooking(db, b.id, 'release');
  assert.equal(await sendReminders(db, mailer, { today: '2027-03-01' }), 0, 'too early');
  assert.equal(await sendReminders(db, mailer, { today: '2027-03-02' }), 1);
  assert.equal(await sendReminders(db, mailer, { today: '2027-03-02' }), 0, 'not sent twice');
  assert.match(mailer.outbox[0].subject, /Reminder/);
  assert.equal(a.slot_date, '2027-03-04');
  assert.equal(await sendReminders(db, mailer, { today: '2027-03-07' }), 0, 'released booking gets none');
});

test('owner gets one job summary two days before the agreement visit is due', async () => {
  const mailer = createMailer({}, { log: { info() {} } });
  const lead = await insertLead(db);
  await db.query(`update leads set option = 'resurface_tile', spa = true, finish = 'fg-sky-blue', tile = 'ts-deep-water' where id = $1`, [lead.id]);
  await reserve(lead, '2027-03-09');
  const run = (today) => sendOwnerReminders(db, mailer, { today, ownerEmail: 'owner@example.com', adminBase: 'https://x' });
  assert.equal(await run('2027-03-03'), 0, 'too early');
  assert.equal(await run('2027-03-04'), 1, 'five days out: two days before the visit deadline');
  assert.equal(await run('2027-03-05'), 0, 'not sent twice');
  const m = mailer.outbox[0];
  assert.equal(m.to, 'owner@example.com');
  assert.match(m.subject, /UPCOMING/);
  assert.match(m.text, /Agreement visit due by: Saturday, March 6, 2027/);
  assert.match(m.text, /Finish: Sky Blue/);
  assert.match(m.text, /Price: \$5,599 \+ \$550 spa = \$6,149/);
});

test('customers see 7 dates a month; booked ones count, the rest stay held back', async () => {
  const v0 = await loadMonth(db, '2027-01', TODAY);
  assert.equal(v0.openCount, 7);
  const days = v0.weeks.flatMap((w) => w.days);
  assert.ok(days.some((d) => d.status === 'held'), 'admin sees held-back dates');
  // Pattern 3 in January: Mon, Wed, Fri, packed from the earliest week.
  assert.ok(v0.openDates.every((d) => [1, 3, 5].includes(new Date(d + 'T00:00:00Z').getUTCDay())));
  const held = days.find((d) => d.status === 'held').date;
  await assert.rejects(reserve(await insertLead(db), held), (e) => e instanceof BookingError);
  await reserve(await insertLead(db), v0.openDates[0]);
  const v1 = await loadMonth(db, '2027-01', TODAY);
  assert.equal(v1.openCount, 6, 'a booking uses one of the 7');
  assert.equal(v1.openDates.includes(held), false);
});

test('hard limits: 3 jobs a week and 12 a month, even for the admin', async () => {
  // Week of Jan 18, 2027: Mon, Wed, Fri booked by the admin, a 4th is refused.
  for (const d of ['2027-01-18', '2027-01-20', '2027-01-22']) await adminBookLead(db, (await insertLead(db)).id, d);
  await assert.rejects(adminBookLead(db, (await insertLead(db)).id, '2027-01-19'), (e) => e.code === 'week_full');
  // Fill February to 12 across weeks (3 a week), then a 13th is refused anywhere in the month.
  const feb = ['01', '03', '05', '08', '10', '12', '15', '17', '19', '22', '24', '26'].map((d) => `2027-02-${d}`);
  for (const d of feb) await adminBookLead(db, (await insertLead(db)).id, d);
  await assert.rejects(adminBookLead(db, (await insertLead(db)).id, '2027-02-27'), (e) => e.code === 'month_full');
  const v = await loadMonth(db, '2027-02', TODAY);
  assert.equal(v.openCount, 0, 'customers see nothing open in a full month');
  // Rescheduling into a full week is refused too.
  const b = await adminBookLead(db, (await insertLead(db)).id, '2027-03-02');
  await assert.rejects(adminUpdateBooking(db, b.id, 'reschedule', { date: '2027-01-21' }), (e) => e.code === 'week_full');
});
