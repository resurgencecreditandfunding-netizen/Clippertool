import { SITE } from '../config/site.js';
import { addDays } from './schedule.js';

const esc = (s) => String(s).replace(/[\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
const compact = (iso) => iso.replaceAll('-', '');

// All-day event on the reserved start date.
export function bookingIcs({ id, date, address }) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Revive Services//Pool Booking//EN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${id}@revive-pool-booking`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(date)}`,
    `DTEND;VALUE=DATE:${compact(addDays(date, 1))}`,
    `SUMMARY:${esc('Pool resurfacing start: ' + SITE.businessName)}`,
    `DESCRIPTION:${esc(`Reserved, pending photo review. The owner calls you to confirm. Questions: ${SITE.phoneDisplay}`)}`,
    address ? `LOCATION:${esc(address)}` : null,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');
}

export function googleCalendarUrl({ date, address }) {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Pool resurfacing start: ${SITE.businessName}`,
    dates: `${compact(date)}/${compact(addDays(date, 1))}`,
    details: `Reserved, pending photo review. Questions: ${SITE.phoneDisplay}`,
    location: address || '',
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}
