// Run hourly (Render cron job). Emails customers 48 hours before their start date.
import { createPool } from '../src/db.js';
import { createMailer } from '../src/mail.js';
import { sendReminders } from '../src/reminders.js';

const db = createPool();
const n = await sendReminders(db, createMailer());
console.log(`Reminders sent: ${n}`);
await db.end();
