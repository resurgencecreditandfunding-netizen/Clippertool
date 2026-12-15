import { SITE } from '../config/site.js';
import { addDays } from './schedule.js';
import { templates } from './mail.js';
import { todayIn } from './util.js';
import { VISIT_DAYS_BEFORE } from '../config/finishes.js';

// Sends the 48-hour reminder for every active booking that starts within the
// next two days and has not had one yet. Safe to run every hour.
export async function sendReminders(db, mailer, { today = todayIn(SITE.timezone) } = {}) {
  const { rows } = await db.query(
    `select b.*, row_to_json(l.*) as lead from bookings b join leads l on l.id = b.lead_id
     where b.status <> 'released' and b.reminder_sent_at is null
       and b.slot_date > $1::date and b.slot_date <= $2::date`,
    [today, addDays(today, 2)],
  );
  let sent = 0;
  for (const b of rows) {
    const claim = await db.query(
      `update bookings set reminder_sent_at = now() where id = $1 and reminder_sent_at is null returning id`,
      [b.id],
    );
    if (!claim.rowCount) continue; // another run took it
    await mailer.send({ to: b.lead.email, ...templates.customerReminder(b.lead, b) });
    sent += 1;
  }
  return sent;
}

// Sends the owner a summary of each job (picks, spa, price, visit deadline) two days
// before the agreement visit is due. Safe to run every hour.
export async function sendOwnerReminders(db, mailer, { today = todayIn(SITE.timezone), ownerEmail, adminBase = '' } = {}) {
  const { rows } = await db.query(
    `select b.*, row_to_json(l.*) as lead from bookings b join leads l on l.id = b.lead_id
     where b.status <> 'released' and b.owner_reminder_sent_at is null
       and b.slot_date > $1::date and b.slot_date <= $2::date`,
    [today, addDays(today, VISIT_DAYS_BEFORE + 2)],
  );
  let sent = 0;
  for (const b of rows) {
    const claim = await db.query(
      `update bookings set owner_reminder_sent_at = now() where id = $1 and owner_reminder_sent_at is null returning id`,
      [b.id],
    );
    if (!claim.rowCount) continue;
    await mailer.send({ to: ownerEmail, ...templates.ownerUpcoming(b.lead, b, `${adminBase}/admin#lead-${b.lead.id}`) });
    sent += 1;
  }
  return sent;
}
