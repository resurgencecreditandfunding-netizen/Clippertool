// Run hourly (Render cron job). Emails customers 48 hours before their start date,
// and the owner a job summary two days before each agreement visit is due.
import { createPool } from '../src/db.js';
import { createMailer } from '../src/mail.js';
import { sendReminders, sendOwnerReminders } from '../src/reminders.js';

const db = createPool();
const mailer = createMailer();
const n = await sendReminders(db, mailer);
const o = process.env.OWNER_EMAIL
  ? await sendOwnerReminders(db, mailer, { ownerEmail: process.env.OWNER_EMAIL, adminBase: (process.env.PUBLIC_URL || '').replace(/\/$/, '') })
  : 0;
console.log(`Reminders sent: ${n} customer, ${o} owner`);
await db.end();
