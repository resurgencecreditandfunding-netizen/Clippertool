// Database-backed calendar: loads settings and bookings, runs the engine,
// and performs bookings inside a locked transaction.

import { MONTHS, MAX_JOBS_PER_MONTH, MAX_JOBS_PER_WEEK } from '../config/site.js';
import { buildMonth, normalizeConfig, isIsoDate, dayStatus, mondayOf } from './schedule.js';
import { tx } from './db.js';

const BOOKING_LOCK = 774411; // pg advisory lock id shared by every booking write

export const isPromoMonth = (m) => MONTHS.some((x) => x.key === m);
export const monthLabel = (m) => MONTHS.find((x) => x.key === m)?.label || m;

export class BookingError extends Error {
  constructor(code, message, status = 409) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export async function getMonthConfig(db, month) {
  const { rows } = await db.query('select value from settings where key = $1', [`month:${month}`]);
  return normalizeConfig(month, rows[0]?.value || {});
}

// Saving from admin stores the full month, so the stored values win over code defaults.
export async function saveMonthConfig(db, month, cfg) {
  const clean = normalizeConfig(month, cfg);
  await db.query(
    `insert into settings (key, value, updated_at) values ($1, $2, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [`month:${month}`, JSON.stringify(clean)],
  );
  return clean;
}

export async function bookedDates(db, month) {
  const { rows } = await db.query(
    `select slot_date from bookings
     where status <> 'released' and to_char(slot_date, 'YYYY-MM') = $1`,
    [month],
  );
  return new Set(rows.map((r) => r.slot_date));
}

// Compute the month and persist the release high-water mark so weeks that
// opened stay open even if a booking is later released.
export async function loadMonth(db, month, today) {
  const cfg = await getMonthConfig(db, month);
  const view = buildMonth(month, cfg, { booked: await bookedDates(db, month), today });
  if (view.releasedWeeks > cfg.releasedHighWater) {
    // Merge only this key so code defaults for untouched settings still apply.
    await db.query(
      `insert into settings (key, value) values ($1, jsonb_build_object('releasedHighWater', $2::int))
       on conflict (key) do update
       set value = settings.value || jsonb_build_object('releasedHighWater',
             greatest(coalesce((settings.value->>'releasedHighWater')::int, 0), $2::int)),
           updated_at = now()`,
      [`month:${month}`, view.releasedWeeks],
    );
  }
  return view;
}

export async function availabilitySummary(db, today) {
  const out = [];
  for (const m of MONTHS) {
    const v = await loadMonth(db, m.key, today);
    out.push({ month: m.key, label: m.label, openCount: v.openCount, soonCount: v.soonCount });
  }
  return out;
}

// Hard job limits: no more than MAX_JOBS_PER_MONTH in a month or
// MAX_JOBS_PER_WEEK in a Monday-to-Sunday week, whoever books.
async function assertCapacity(c, date, excludeId = null) {
  const { rows } = await c.query(
    `select count(*) filter (where to_char(slot_date, 'YYYY-MM') = $1)::int as month,
            count(*) filter (where slot_date between $2::date and $2::date + 6)::int as week
       from bookings where status <> 'released' and ($3::uuid is null or id <> $3::uuid)`,
    [date.slice(0, 7), mondayOf(date), excludeId],
  );
  if (rows[0].month >= MAX_JOBS_PER_MONTH) throw new BookingError('month_full', `That month already has ${MAX_JOBS_PER_MONTH} jobs.`);
  if (rows[0].week >= MAX_JOBS_PER_WEEK) throw new BookingError('week_full', `That week already has ${MAX_JOBS_PER_WEEK} jobs.`);
}

const pushHistory = (action, extra = {}) => JSON.stringify([{ at: new Date().toISOString(), action, ...extra }]);

/** Customer reserves a date. Serialized with an advisory lock; the unique index is the backstop. */
export async function reserveSlot(db, { leadId, token, date, today }) {
  if (!isIsoDate(date)) throw new BookingError('bad_date', 'Pick a date from the calendar.', 400);
  const month = date.slice(0, 7);
  if (!isPromoMonth(month)) throw new BookingError('bad_month', 'That month is not part of this offer.', 400);

  try {
    return await tx(db, async (c) => {
      await c.query('select pg_advisory_xact_lock($1)', [BOOKING_LOCK]);
      const lead = (await c.query('select * from leads where id = $1 and token = $2', [leadId, token])).rows[0];
      if (!lead) throw new BookingError('no_lead', 'We could not find your request. Please start again.', 404);
      if (!lead.in_service_area) throw new BookingError('out_of_area', 'Online booking is for our service area only.', 400);

      const existing = (await c.query(`select * from bookings where lead_id = $1 and status <> 'released'`, [leadId])).rows[0];
      if (existing) {
        if (existing.slot_date === date) return existing;
        throw new BookingError('already_booked', 'You already reserved a date. Call us to change it.');
      }

      const cfg = await getMonthConfig(c, month);
      const view = buildMonth(month, cfg, { booked: await bookedDates(c, month), today });
      if (dayStatus(view, date) !== 'open') {
        throw new BookingError('unavailable', 'That date was just taken. Pick another open date.');
      }
      await assertCapacity(c, date).catch((e) => {
        throw e instanceof BookingError ? new BookingError('unavailable', 'That date was just taken. Pick another open date.') : e;
      });
      const { rows } = await c.query(
        `insert into bookings (lead_id, slot_date, status, history) values ($1, $2, 'reserved', $3) returning *`,
        [leadId, date, pushHistory('reserved', { by: 'customer' })],
      );
      await c.query(`update leads set wants_estimate = false where id = $1`, [leadId]);
      return rows[0];
    });
  } catch (err) {
    if (err.code === '23505') throw new BookingError('unavailable', 'That date was just taken. Pick another open date.');
    throw err;
  }
}

/** Admin actions: confirm, release, reschedule. */
export async function adminUpdateBooking(db, id, action, { date } = {}) {
  try {
    return await tx(db, async (c) => {
      await c.query('select pg_advisory_xact_lock($1)', [BOOKING_LOCK]);
      const b = (await c.query('select * from bookings where id = $1 for update', [id])).rows[0];
      if (!b) throw new BookingError('not_found', 'Booking not found.', 404);
      if (b.status === 'released' && action !== 'reschedule') {
        throw new BookingError('released', 'This booking was released. Reschedule it to book a new date.');
      }
      let sql;
      let params;
      if (action === 'confirm') {
        sql = `update bookings set status = 'confirmed', updated_at = now(), history = history || $2 where id = $1 returning *`;
        params = [id, pushHistory('confirmed', { by: 'admin' })];
      } else if (action === 'release') {
        sql = `update bookings set status = 'released', updated_at = now(), history = history || $2 where id = $1 returning *`;
        params = [id, pushHistory('released', { by: 'admin' })];
      } else if (action === 'reschedule') {
        if (!isIsoDate(date)) throw new BookingError('bad_date', 'Pick a valid date.', 400);
        // The owner may place a job on any date that is free. Blocking and
        // release rules only limit what customers can pick.
        const clash = await c.query(
          `select 1 from bookings where slot_date = $1 and status <> 'released' and id <> $2`,
          [date, id],
        );
        if (clash.rowCount) throw new BookingError('unavailable', 'Another job is already on that date.');
        await assertCapacity(c, date, id);
        const newStatus = b.status === 'released' ? 'reserved' : b.status;
        sql = `update bookings set slot_date = $2, status = $3, reminder_sent_at = null, updated_at = now(),
               history = history || $4 where id = $1 returning *`;
        params = [id, date, newStatus, pushHistory('rescheduled', { by: 'admin', from: b.slot_date, to: date })];
      } else {
        throw new BookingError('bad_action', 'Unknown action.', 400);
      }
      return (await c.query(sql, params)).rows[0];
    });
  } catch (err) {
    if (err.code === '23505') throw new BookingError('unavailable', 'Another job is already on that date.');
    throw err;
  }
}

/** Admin books a date for a lead that has no active booking (for example after an estimate visit). */
export async function adminBookLead(db, leadId, date) {
  if (!isIsoDate(date)) throw new BookingError('bad_date', 'Pick a valid date.', 400);
  try {
    return await tx(db, async (c) => {
      await c.query('select pg_advisory_xact_lock($1)', [BOOKING_LOCK]);
      const lead = (await c.query('select id from leads where id = $1', [leadId])).rows[0];
      if (!lead) throw new BookingError('not_found', 'Lead not found.', 404);
      const active = await c.query(`select 1 from bookings where lead_id = $1 and status <> 'released'`, [leadId]);
      if (active.rowCount) throw new BookingError('already_booked', 'This lead already has a date. Reschedule it instead.');
      const clash = await c.query(`select 1 from bookings where slot_date = $1 and status <> 'released'`, [date]);
      if (clash.rowCount) throw new BookingError('unavailable', 'Another job is already on that date.');
      await assertCapacity(c, date);
      const { rows } = await c.query(
        `insert into bookings (lead_id, slot_date, status, history) values ($1, $2, 'confirmed', $3) returning *`,
        [leadId, date, pushHistory('booked', { by: 'admin' })],
      );
      return rows[0];
    });
  } catch (err) {
    if (err.code === '23505') throw new BookingError('unavailable', 'Another job is already on that date.');
    throw err;
  }
}
