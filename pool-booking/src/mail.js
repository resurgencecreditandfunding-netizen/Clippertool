// Email. Sends through the business Gmail account when GMAIL_ADDRESS and
// GMAIL_APP_PASSWORD are set (Google account > Security > App passwords).
// RESEND_API_KEY is still supported as an alternative. With neither set, emails
// are printed to the server log so you can test locally.
import nodemailer from 'nodemailer';
import { SITE } from '../config/site.js';
import { monthLabel } from './calendar.js';
import { bookingIcs, googleCalendarUrl } from './ics.js';
import { inquiryRows, serviceNames } from './inquiries.js';
import { finishName, tileName } from '../config/finishes.js';
import { quoteText } from './pricing.js';
import { visitBy } from './schedule.js';
import { CONDITION_LABELS, OPTION_LABELS, STATUS_LABELS, escapeHtml as h, prettyDate } from './util.js';

export function createMailer(env = process.env, { fetchImpl = fetch, log = console, transport } = {}) {
  const outbox = [];
  const gmail = env.GMAIL_ADDRESS && env.GMAIL_APP_PASSWORD
    ? transport || nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 30000, auth: { user: env.GMAIL_ADDRESS, pass: env.GMAIL_APP_PASSWORD.replace(/\s+/g, '') } })
    : null;
  log.info?.(gmail ? `Email: sending through Gmail as ${env.GMAIL_ADDRESS}` : env.RESEND_API_KEY ? 'Email: sending through Resend' : `Email: NOT CONFIGURED (missing ${['GMAIL_ADDRESS', 'GMAIL_APP_PASSWORD'].filter((k) => !env[k]).join(' and ')}), messages are only printed to this log`);
  return {
    outbox, // kept for tests
    async send({ to, subject, text, html, attachments }) {
      if (typeof to === 'string' && to.includes(',')) to = to.split(',').map((x) => x.trim()).filter(Boolean);
      const from = gmail ? `${SITE.businessName} <${env.GMAIL_ADDRESS}>` : env.MAIL_FROM || `${SITE.businessName} <onboarding@resend.dev>`;
      const msg = { from, to, subject, text, html, attachments };
      if (env.REPLY_TO) msg.reply_to = env.REPLY_TO;
      outbox.push(msg);
      if (!to) return { skipped: true };
      if (gmail) {
        try {
          await gmail.sendMail({
            from, to, subject, text, html,
            replyTo: env.REPLY_TO || undefined,
            attachments: (attachments || []).map((a) => ({ filename: a.filename, content: Buffer.from(a.content, 'base64') })),
          });
          log.info?.(`Email sent: "${subject}"`);
          return { ok: true };
        } catch (err) {
          log.error?.(`Gmail send failed: ${err.message}`);
          return { ok: false };
        }
      }
      if (!env.RESEND_API_KEY) {
        log.info?.(`[mail:dev] to=${to} subject="${subject}"\n${text}`);
        return { skipped: true };
      }
      try {
        const res = await fetchImpl('https://api.resend.com/emails', {
          method: 'POST',
          headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
          body: JSON.stringify(msg),
        });
        if (!res.ok) log.error?.(`Resend failed (${res.status}): ${await res.text()}`);
        return { ok: res.ok };
      } catch (err) {
        log.error?.(`Resend error: ${err.message}`);
        return { ok: false };
      }
    },
  };
}

const poolSize = (l) =>
  l.pool_size_unknown ? 'Not sure' : `${Number(l.pool_length)} ft x ${Number(l.pool_width)} ft (about ${Math.round(l.pool_length * l.pool_width)} sq ft)`;

export function answerRows(lead) {
  return [
    ['Month', monthLabel(lead.month)],
    ['Option', OPTION_LABELS[lead.option] || lead.option],
    ['Finish', finishName(lead.finish) || 'Picked with the date'],
    ...(lead.option === 'resurface_tile' ? [['Tile', tileName(lead.tile, '', true) || 'Picked with the date'], ['Second choice tile', tileName(lead.tile2, '', true) || 'None']] : []),
    ['Condition', CONDITION_LABELS[lead.condition] || lead.condition],
    ...(lead.pool_size_unknown ? [] : [['Pool size', poolSize(lead)]]),
    ['Spa', lead.spa ? 'Yes' : 'No'],
    ['Price', quoteText(lead) + ' (upgrades priced at the visit)'],
    ['ZIP', `${lead.zip}${lead.county ? ` (${lead.county} County)` : ''}${lead.in_service_area ? '' : ' OUTSIDE SERVICE AREA'}`],
    ['Name', lead.name],
    ['Phone', lead.phone],
    ['Email', lead.email],
    ['Address', lead.address],
    ['Wants', lead.wants_estimate ? 'In-person estimate' : 'Book online'],
    ...(lead.referral ? [['Referred by', lead.referral]] : []),
    ['UTM', Object.entries(lead.utm || {}).map(([k, v]) => `${k}=${v}`).join(', ') || 'none'],
  ];
}

// Share link in the customer's booking email, only when the offer has a reward.
const usd = (n) => `$${Number(n).toLocaleString('en-US')}`;
const referralText = (lead) => (lead.referralLink && lead.referralReward
  ? `\nShare this link with a neighbor: ${lead.referralLink}\nWhen their job is finished and paid, we send you ${usd(lead.referralReward)}.\n`
  : '');
const referralHtml = (lead) => (lead.referralLink && lead.referralReward
  ? `<p><b>Share with a neighbor.</b> Send them this link: <a href="${h(lead.referralLink)}">${h(lead.referralLink)}</a>. When their job is finished and paid, we send you ${h(usd(lead.referralReward))}.</p>`
  : '');

// "Light blue quartz with Blue glass mosaic tile"
// internal = true adds supplier codes, for emails to the owner.
export const selectionText = (lead, internal = false) =>
  [finishName(lead.finish), lead.option === 'resurface_tile' ? tileName(lead.tile, ' tile', internal) : '']
    .filter(Boolean).join(' with ')
  + (lead.option === 'resurface_tile' && lead.tile2 ? ` (second choice tile: ${tileName(lead.tile2, '', internal)})` : '');

const visitLine = (booking) =>
  `The owner meets you at the pool on or before ${prettyDate(visitBy(booking.slot_date))} to measure, confirm your finish and sign the service agreement. Work does not start without a signed agreement.`;

const table = (rows) =>
  `<table cellpadding="6" style="border-collapse:collapse;font:15px/1.4 Arial,sans-serif">${rows
    .map(([k, v]) => `<tr><td style="color:#555;vertical-align:top"><b>${h(k)}</b></td><td>${h(v)}</td></tr>`)
    .join('')}</table>`;

const wrap = (body) => `<div style="font:16px/1.5 Arial,sans-serif;color:#10222e;max-width:560px">${body}
<p style="color:#555;font-size:13px;margin-top:24px">${h(SITE.businessName)} | ${h(SITE.phoneDisplay)}${SITE.license ? ` | License #${h(SITE.license)}` : ''}</p></div>`;

export const templates = {
  ownerNewLead(lead, photoLinks, adminUrl) {
    const rows = answerRows(lead);
    const tag = !lead.in_service_area ? 'OUT OF AREA' : lead.wants_estimate ? 'ESTIMATE REQUEST' : 'NEW LEAD';
    return {
      subject: `${tag}: ${lead.name}, ${monthLabel(lead.month)}, ${lead.zip}`,
      text: `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nPhotos:\n${photoLinks.join('\n')}\n\nAdmin: ${adminUrl}`,
      html: wrap(`<h2>${h(tag)}</h2>${table(rows)}<h3>Photos</h3><p>${photoLinks
        .map((u, i) => `<a href="${h(u)}">Photo ${i + 1}</a>`)
        .join(' | ')}</p><p><a href="${h(adminUrl)}">Open in admin</a></p>`),
    };
  },
  ownerBooked(lead, booking, adminUrl) {
    return {
      subject: `DATE RESERVED: ${prettyDate(booking.slot_date)} for ${lead.name}`,
      text: `${lead.name} reserved ${prettyDate(booking.slot_date)}.\nStatus: ${STATUS_LABELS[booking.status]}\nPhone: ${lead.phone}\nPicked: ${selectionText(lead, true) || 'no finish picked'}\nSpa: ${lead.spa ? 'Yes' : 'No'}\nPrice: ${quoteText(lead)} (upgrades priced at the visit)\nAgreement visit due by: ${prettyDate(visitBy(booking.slot_date))}\nReview the photos and call to set the visit.\n${adminUrl}`,
      html: wrap(`<h2>Date reserved</h2><p><b>${h(lead.name)}</b> reserved <b>${h(prettyDate(booking.slot_date))}</b>.</p>
<p>Status: ${h(STATUS_LABELS[booking.status])}. Phone: <a href="tel:${h(lead.phone)}">${h(lead.phone)}</a></p>
<p>Picked: <b>${h(selectionText(lead, true) || 'no finish picked')}</b><br>Spa: ${lead.spa ? 'Yes' : 'No'}<br>Price: <b>${h(quoteText(lead))}</b> (upgrades priced at the visit)</p>
<p>Agreement visit due by: <b>${h(prettyDate(visitBy(booking.slot_date)))}</b></p>
<p>Review the photos and call to set the visit.</p><p><a href="${h(adminUrl)}">Open in admin</a></p>`),
    };
  },
  // Sent to the owner a few days before the agreement visit is due: everything to confirm.
  ownerUpcoming(lead, booking, adminUrl) {
    const rows = [
      ['Start date', prettyDate(booking.slot_date)],
      ['Agreement visit due by', prettyDate(visitBy(booking.slot_date))],
      ['Status', STATUS_LABELS[booking.status]],
      ...answerRows(lead).filter(([k]) => k !== 'UTM'),
    ];
    return {
      subject: `UPCOMING: ${lead.name}, starts ${prettyDate(booking.slot_date)}`,
      text: `Confirm this job and set the agreement visit.\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nAdmin: ${adminUrl}`,
      html: wrap(`<h2>Upcoming job</h2><p>Confirm this job and set the agreement visit.</p>${table(rows)}<p><a href="${h(adminUrl)}">Open in admin</a></p>`),
    };
  },
  customerLeadReceived(lead) {
    const first = lead.name.split(' ')[0];
    const body = !lead.in_service_area
      ? `Your ZIP code is outside our usual service area. The owner reviews your photos and calls you ${SITE.callbackWindow} to talk about your pool.`
      : `You asked for an in-person estimate. The owner reviews your photos and calls you ${SITE.callbackWindow} to set a time.`;
    return {
      subject: `We received your pool details`,
      text: `Hi ${first},\n\nWe received your answers and photos. ${body}\n\nYou pay nothing up front.\n\n${SITE.businessName}\n${SITE.phoneDisplay}`,
      html: wrap(`<p>Hi ${h(first)},</p><p>We received your answers and photos. ${h(body)}</p><p>You pay nothing up front.</p>`),
    };
  },
  customerBooked(lead, booking) {
    const first = lead.name.split(' ')[0];
    const date = prettyDate(booking.slot_date);
    const gcal = googleCalendarUrl({ date: booking.slot_date, address: lead.address });
    const pickedText = selectionText(lead);
    const picked = (pickedText ? `Your pick: ${pickedText}.\n` : '') + `Your price: ${quoteText(lead)}. Due today: $0.\n`;
    return {
      subject: `Your date is reserved: ${date}`,
      text: `Hi ${first},\n\nYour resurfacing start date is reserved: ${date}.\nStatus: Reserved, pending photo review.\n${picked}\nNext steps:\n1. The owner reviews your photos.\n2. The owner calls you ${SITE.callbackWindow} to set a time for your agreement visit.\n3. ${visitLine(booking)}\n\nYou pay nothing up front. The Material Cost payment is due only after draining and surface prep are complete.\n\nAdd to Google Calendar: ${gcal}\n${referralText(lead)}\n${SITE.businessName}\n${SITE.phoneDisplay}`,
      html: wrap(`<p>Hi ${h(first)},</p><p>Your resurfacing start date is reserved: <b>${h(date)}</b>.<br>Status: Reserved, pending photo review.${pickedText ? `<br>Your pick: ${h(pickedText)}.` : ''}<br>Your price: <b>${h(quoteText(lead))}</b>. Due today: $0.</p>
<p><b>Next steps</b></p><ol><li>The owner reviews your photos.</li><li>The owner calls you ${h(SITE.callbackWindow)} to set a time for your agreement visit.</li><li>${h(visitLine(booking))}</li></ol>
<p>You pay nothing up front. The Material Cost payment is due only after draining and surface prep are complete.</p>
<p><a href="${h(gcal)}">Add to Google Calendar</a>. The attached file adds the date to Apple or Outlook calendars.</p>${referralHtml(lead)}`),
      attachments: [
        { filename: 'pool-resurfacing.ics', content: Buffer.from(bookingIcs({ id: booking.id, date: booking.slot_date, address: lead.address })).toString('base64') },
      ],
    };
  },
  customerConfirmed(lead, booking) {
    const date = prettyDate(booking.slot_date);
    return {
      subject: `Your date is confirmed: ${date}`,
      text: `Hi ${lead.name.split(' ')[0]},\n\nThe owner reviewed your photos. Your start date is confirmed: ${date}.\n\n${visitLine(booking)}\n\n${SITE.businessName}\n${SITE.phoneDisplay}`,
      html: wrap(`<p>Hi ${h(lead.name.split(' ')[0])},</p><p>The owner reviewed your photos. Your start date is confirmed: <b>${h(date)}</b>.</p><p>${h(visitLine(booking))}</p>`),
    };
  },
  customerRescheduled(lead, booking) {
    const date = prettyDate(booking.slot_date);
    return {
      subject: `Your new start date: ${date}`,
      text: `Hi ${lead.name.split(' ')[0]},\n\nYour start date moved to ${date}.\n\n${visitLine(booking)}\n\n${SITE.businessName}\n${SITE.phoneDisplay}`,
      html: wrap(`<p>Hi ${h(lead.name.split(' ')[0])},</p><p>Your start date moved to <b>${h(date)}</b>.</p><p>${h(visitLine(booking))}</p>`),
      attachments: [
        { filename: 'pool-resurfacing.ics', content: Buffer.from(bookingIcs({ id: booking.id, date: booking.slot_date, address: lead.address })).toString('base64') },
      ],
    };
  },
  ownerInquiry(inq, photoLinks, adminUrl) {
    const rows = inquiryRows(inq);
    const tag = inq.in_service_area ? 'NEW ESTIMATE REQUEST' : 'OUT OF AREA REQUEST';
    return {
      subject: `${tag}: ${serviceNames[inq.service] || inq.service}, ${inq.name}, ${inq.zip}`,
      text: `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nPhotos:\n${photoLinks.join('\n') || 'none'}\n\nAdmin: ${adminUrl}`,
      html: wrap(`<h2>${h(tag)}</h2>${table(rows)}<h3>Photos</h3><p>${photoLinks.length ? photoLinks
        .map((u, i) => `<a href="${h(u)}">Photo ${i + 1}</a>`).join(' | ') : 'None'}</p><p><a href="${h(adminUrl)}">Open in admin</a></p>`),
    };
  },
  customerInquiry(inq) {
    const first = inq.name.split(' ')[0];
    const svc = (serviceNames[inq.service] || 'project').toLowerCase();
    const area = inq.in_service_area ? '' : ' Your ZIP code is outside our usual service area, and we still review every request.';
    return {
      subject: 'We received your estimate request',
      text: `Hi ${first},\n\nWe received your ${svc} request.${area} We will ${inq.contact_pref === 'email' ? 'email' : 'call'} you ${SITE.callbackWindow}.\n\nNeed us sooner: call ${SITE.phoneDisplay}.\n\n${SITE.businessName}`,
      html: wrap(`<p>Hi ${h(first)},</p><p>We received your ${h(svc)} request.${h(area)} We will ${inq.contact_pref === 'email' ? 'email' : 'call'} you ${h(SITE.callbackWindow)}.</p>
<p>Need us sooner: call <a href="tel:${h(SITE.phoneE164)}">${h(SITE.phoneDisplay)}</a>.</p>`),
    };
  },
  customerReminder(lead, booking) {
    const date = prettyDate(booking.slot_date);
    return {
      subject: `Reminder: your pool resurfacing starts ${date}`,
      text: `Hi ${lead.name.split(' ')[0]},\n\nYour pool resurfacing starts ${date}.\n\nBefore we arrive:\n- Move patio furniture, grills and planters away from the pool. Chipping out the old finish makes dust. We cover what stays, but moving it is best.\n- Leave the gate unlocked, and make sure we can use an outside water spigot and a power outlet.\n- Keep pets inside while we work.\n\nQuestions: call ${SITE.phoneDisplay}.\n\n${SITE.businessName}`,
      html: wrap(`<p>Hi ${h(lead.name.split(' ')[0])},</p><p>Your pool resurfacing starts <b>${h(date)}</b>.</p>
<p><b>Before we arrive</b></p><ul><li>Move patio furniture, grills and planters away from the pool. Chipping out the old finish makes dust. We cover what stays, but moving it is best.</li><li>Leave the gate unlocked, and make sure we can use an outside water spigot and a power outlet.</li><li>Keep pets inside while we work.</li></ul>
<p>Questions: call <a href="tel:${h(SITE.phoneE164)}">${h(SITE.phoneDisplay)}</a>.</p>`),
    };
  },
};
