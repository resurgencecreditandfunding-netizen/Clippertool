# Revive Services: quartz resurfacing landing page and booking system

One page, one job: a visitor from the Facebook ad answers 8 short questions, uploads 3 to 5 pool photos, and reserves a start date in January, February or March 2027.

- **App:** Node.js (Fastify). The landing page is plain HTML, CSS and JavaScript with no framework, so it loads fast in the Facebook in-app browser.
- **Data:** Postgres. Bookings are protected by a database lock and a unique index, so one slot can never hold two jobs.
- **Photos:** Compressed in the browser (HEIC included), then stored in Cloudflare R2.
- **Email:** Resend. The owner gets an instant alert. The customer gets a confirmation and a 48-hour reminder.
- **Tracking:** Meta Pixel plus the Conversions API, deduplicated with shared event IDs. UTM parameters are saved with each lead.
- **Hosting:** Render: one web service, one Postgres database and one daily cron job.

---

## 1. Before launch checklist

Fill in every item. Search the code for `PLACEHOLDER` to find them all.

| What | Where |
|---|---|
| License number | `config/site.js` → `license` |
| Headline and prices, word for word as in the ad | `views/index.html`, section marked `1. HERO` |
| Before and after photos of your own jobs | `views/index.html` hero `.ph` boxes; put the files in `public/img/` |
| Owner photo and a short note in the owner's words | `views/index.html`, section `2. REASON WHY` |
| Process steps match how you work | Same section, the list |
| Real reviews, or delete the block | `views/index.html`, section `REVIEWS` |
| FAQ: chip-out, acid wash, permits, refill water, startup chemicals | `views/index.html`, section `8. FAQ` |
| Price above 450 sq ft or above 110 linear ft of tile | FAQ |
| Job length in days | FAQ |
| Payment milestones (Material Cost amount, balance) | FAQ |
| Privacy policy link | Footer |
| Callback promise ("within 1 business day") | `config/site.js` → `callbackWindow` |
| Prep steps in the reminder email | `src/mail.js` → `customerReminder` |
| Meta Pixel ID and Conversions API token | Render environment (section 4) |

Copy rules used throughout: no em dashes, no rhetorical questions, no emojis, no hype words. Short declarative sentences in second person. Keep to them when you fill in placeholders.

**Images:** export each photo as WebP, about 800 x 600 and under 120 KB. Replace a placeholder box with:

```html
<img src="/img/before.webp" width="800" height="600" alt="Pool surface before resurfacing" fetchpriority="high">
```

Keep the `width` and `height` attributes. They stop the page from jumping while it loads, which protects your Lighthouse score.

---

## 2. Deploy on Render

1. **Cloudflare R2** (photo storage):
   1. Cloudflare dashboard → R2 → Create bucket, for example `pool-photos`. Leave it **private**: the app serves photos through signed links.
   2. R2 → Manage API tokens → Create token with **Object Read & Write** on that bucket.
   3. Note the Account ID, Access Key ID and Secret Access Key.
2. **Resend** (email):
   1. resend.com → Domains → add your domain and add the DNS records it shows you.
   2. API Keys → create a key with sending access.
   3. Until the domain is verified, Resend only delivers to your own account email.
3. **Render:**
   1. New → Blueprint → pick this repository. Render reads `pool-booking/render.yaml` and creates the database, the web service and the reminder job.
   2. Fill in the values it asks for (section 4).
   3. After the first deploy, open `https://<your-service>.onrender.com/admin` and log in with `ADMIN_PASSWORD`.
   4. Point your domain at the service: Settings → Custom Domains. Then set `PUBLIC_URL` to that domain.

Cost on Render at the time of writing: about $7 a month for the web service (Starter), about $6 to $7 for Postgres (Basic 256 MB), and $1 minimum for the cron job. Do not use the free tiers for paid traffic: free web services sleep and take 30 to 60 seconds to wake, and free databases expire.

The database tables are created automatically on every start. `npm run migrate` does the same thing by hand.

---

## 3. Run it locally

```bash
cd pool-booking
npm install
createdb pool                      # Postgres 14 or newer
cp .env.example .env               # then edit DATABASE_URL and ADMIN_PASSWORD
node --env-file=.env src/index.js  # http://localhost:3000  and  /admin
```

Without `RESEND_API_KEY`, emails print to the terminal. Without R2 settings, photos are saved in `data/uploads/`.

---

## 4. Settings reference

### Environment variables (Render → your service → Environment)

| Variable | Required | What it does |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection. Render fills this in from the Blueprint. |
| `ADMIN_PASSWORD` | yes | Password for `/admin`. Use 16 or more characters. |
| `SESSION_SECRET` | yes | Signs admin logins and photo links. Render generates it. If you change it, everyone is logged out and old photo links in emails stop working. |
| `PUBLIC_URL` | yes | Your site address, for example `https://resurface.reviveservicesfl.com`. Used in email links. |
| `RESEND_API_KEY` | yes | Sends email. |
| `MAIL_FROM` | yes | Sender, for example `Revive Services <bookings@yourdomain.com>`. Its domain must be verified in Resend. |
| `OWNER_EMAIL` | yes | Who gets new-lead alerts. Separate several addresses with commas. |
| `REPLY_TO` | no | Where customer replies go. |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | yes in production | Photo storage. Without them, photos are lost on every redeploy. |
| `META_PIXEL_ID` | for ads | Your Pixel ID. Empty means no Pixel and no Conversions API. |
| `META_CAPI_TOKEN` | for ads | Conversions API access token (section 6). Keep it secret. |
| `META_TEST_EVENT_CODE` | no | Sends server events to Events Manager → Test events. Remove it after testing. |
| `META_API_VERSION` | no | Graph API version. Default `v21.0`. |

The reminder cron job needs `DATABASE_URL`, `RESEND_API_KEY`, `MAIL_FROM` and `REPLY_TO` as well.

### Business details: `config/site.js`

`businessName`, `phoneDisplay`, `phoneE164` (tap-to-call format), `license`, `timezone`, `callbackWindow`. Edit the file, commit, and Render redeploys.

### Service area: `config/service-zips.json`

244 ZIP codes across Volusia, Seminole, Orange, Osceola, Lake and Brevard counties, taken from GeoNames postal data. To add a ZIP, add a line such as `"32999": {"county": "Brevard", "city": "Example"}`. To drop one, delete its line. A visitor outside the list sees a polite message, still sends photos and details, and gets no calendar. You get an email marked `OUT OF AREA`.

Some ZIP codes cross county lines. If you get a lead from a ZIP near the edge of your area, check the address.

### Scheduling: admin → Calendars

Each month has its own settings. A **Save** button saves that month only.

| Setting | Meaning | Default |
|---|---|---|
| Weekly pattern | 3 slots: Mon, Wed, Fri. 2 slots: Tue, Thu. 1 slot: the single day you pick. 0: week blocked. | Jan 3, Feb 2, Mar 2 |
| Single day | The weekday used when the pattern is 1 slot | Wednesday |
| Pattern this week | Overrides the month pattern for one week | Month default |
| Block percent | Share of pattern days the system blocks. 40 on 13 days blocks 5. | 0 |
| Block seed | Decides which days get blocked. Leave it blank for a stable choice. Type any new word to reshuffle. | blank (month key) |
| Click a day | Open day: blocks it. Blocked day: unblocks it. To swap, unblock one day and block another. | |
| Visible weeks (N) | Customers can book the next N weeks of the month, counted from the current week. Later weeks show "Opening soon." | 2 |
| Release when open dates below | When the open dates in released weeks fall below this number, the next week opens. It repeats until the count is met or the month runs out. | 2 |
| Opens on date | Opens that week, and every week before it, on that date even if the threshold is not reached | none |
| Minimum notice (days) | Dates closer than this to today cannot be booked online | 3 |
| Reset released weeks | Weeks that opened stay open, even after a booking is released. This button hides them again, back to what the current rules allow. | |

Rules worth knowing:

- **Weeks** start on Monday. A week at the start or end of a month holds only that month's days. January's first week holds only Friday, January 1.
- **January 1** (New Year's Day) is blocked by default. Click it in admin to open it.
- **Blocking is stable.** The system ranks pattern days with a hash of the seed and the date. The same settings always block the same days, and raising the percentage only adds days. Changing the weekly pattern changes the set of pattern days, so the blocked days can change too.
- **Customers see only Open, Unavailable or Opening soon.** Booked and blocked days look identical.
- **One job per date.** Every booking runs inside a database transaction that holds a lock, and a unique index on the date backs it up. The tests fire 20 simultaneous requests at one date: exactly one succeeds.
- **The landing page count** ("3 dates open in January") counts the open dates in released weeks. It refreshes every 30 seconds, and right away after a booking or an admin change.

### Bookings: admin → Leads and bookings

- New bookings are **Reserved, pending photo review**.
- **Confirm** marks it confirmed and, if the box is ticked, emails the customer.
- **Reschedule** moves it to any free date. Your own changes skip the block and release rules, which only limit customers. The only rule is one job per date. The customer gets the new date and a calendar file.
- **Release** frees the date. The slot reopens for customers unless the day is blocked.
- **Book a date** appears on leads without a booking, such as estimate requests. It creates a confirmed booking.
- **Export CSV** downloads every lead with answers, booking status, UTM fields and photo links that work for 30 days.
- Filters cover pending review, confirmed, estimate requests, out of area, and leads that never picked a date. The last group is worth a call.

### Emails

| When | To | Template in `src/mail.js` |
|---|---|---|
| Questionnaire submitted | Owner | `ownerNewLead`: every answer, UTM, photo links valid 60 days |
| Date reserved | Owner | `ownerBooked` |
| Date reserved | Customer | `customerBooked`, with a calendar file attached |
| Estimate request or outside the area | Customer | `customerLeadReceived` |
| Admin confirms | Customer | `customerConfirmed` |
| Admin reschedules or books | Customer | `customerRescheduled` |
| 2 days before the start date | Customer | `customerReminder` |

The reminder job runs daily at 9:00 AM Eastern. It emails every active booking that starts within the next 2 days and has not had a reminder yet. Each booking gets one reminder; rescheduling resets it. To change the time, edit `schedule` in `render.yaml`. It is in UTC: 9:00 AM Eastern is 14:00 UTC in winter.

---

## 5. Tracking (Meta)

| Event | When | Fired by |
|---|---|---|
| PageView, ViewContent | Page load | Pixel. ViewContent also goes through the Conversions API. |
| Lead | After the server stores a real questionnaire submission | Pixel and the Conversions API, same `event_id` (`lead.<id>`) |
| Schedule | After a date is reserved | Pixel and the Conversions API, same `event_id` (`schedule.<id>`) |

- Lead never fires on page view or button clicks. The page-view endpoint refuses any event except ViewContent (this is tested).
- Conversions API events carry hashed email, phone, name, ZIP, state and country, plus IP, user agent, `_fbp` and `_fbc`. If `_fbc` is missing, it is rebuilt from the `fbclid` in the ad URL.
- The Pixel script loads after the page finishes loading. That protects page speed. Events queue until it loads, and the server sends its copy of each event right away.
- UTM fields (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `fbclid`), the landing URL and the referrer are saved with each lead. The last ad click wins.

**Setup:**
1. Events Manager → your Pixel → copy the Pixel ID into `META_PIXEL_ID`.
2. Settings → Conversions API → Generate access token → paste it into `META_CAPI_TOKEN` on Render. Never put it in code or chat.
3. Test: put the code from Test events into `META_TEST_EVENT_CODE`, open the site, and submit a test lead. You should see each event twice, once from the browser and once from the server, marked "Deduplicated." Then remove the test code.
4. In Ads Manager, optimize the campaign for **Lead** or **Schedule**.
5. Add UTM tags to the ad URL, for example `?utm_source=facebook&utm_medium=paid&utm_campaign=resurface-q1&utm_content={{ad.name}}`.

---

## 6. Tests

```bash
cd pool-booking
npm test            # 40 tests: scheduling rules, booking race, API flow (needs Postgres)
npm run test:e2e    # browser run on emulated iPhone 13 and Pixel 7 with real HEIC files
npm run lighthouse  # mobile Lighthouse audit, fails below 85
```

Tests use `TEST_DATABASE_URL` (default `postgres://pool:pool@localhost/pool_test`) and **erase that database**. Never point it at production.

What is covered:
- **Patterns:** 3/2/1/0 slots per week, monthly defaults, single-week overrides.
- **Blocking:** percentage count, stability across runs, a new seed reshuffles, a higher percentage keeps earlier blocks, manual block, unblock and swap, New Year's Day.
- **Phased release:** N visible weeks, counting from the current week, threshold release (including past fully blocked weeks), date release, and weeks staying open after a booking is released.
- **Booking:** 20 simultaneous requests for one date give exactly one booking. The database refuses a duplicate even without the app check. Blocked, unreleased, non-pattern, too-soon and out-of-month dates are refused. One active booking per lead. Out-of-area leads cannot book.
- **Admin:** confirm, reschedule, release (the slot reopens unless the day is blocked), book for a lead, login required, CSV export with formula escaping.
- **Notifications and tracking:** owner email with answers and photo links, customer emails, the 48-hour reminder sent exactly once, shared Pixel and Conversions API event IDs, hashed user data, Lead refused from the page-view endpoint, UTM storage.
- **Uploads:** 3 to 5 photos required, non-JPEG refused, tampered or unsigned photo links refused. The browser test uploads two real iPhone-style HEIC files (4032 x 3024, one with EXIF rotation) and one JPEG. It checks that each upload is a JPEG no larger than 1600 px and that the rotated photo comes out upright.

Results at handoff: 40/40 tests pass. The browser flow passes on emulated iPhone 13 and Pixel 7. Lighthouse mobile scores 100 for performance, accessibility, best practices and SEO, with 0.9 s FCP, 1.2 s LCP, 40 ms TBT and 0 CLS.

**Limits of that testing.** The browser runs used Chromium emulating each phone, not real Safari. Chromium cannot decode HEIC, so it tested the hardest path, the lazy-loaded heic2any decoder. On an iPhone, Safari normally converts HEIC to JPEG when the photo is picked, so the decoder rarely loads at all. The Lighthouse run had no Pixel script (the test machine had no route to Facebook) and no real hero photos. Expect a few points lower once both are in. The score stays well above 85 if the photos follow the size rules in section 1.

**Manual check before launch, about 10 minutes:**
1. iPhone, Safari: open the live site from a Facebook ad preview or a Messenger link, so it runs in the in-app browser too. Complete the questionnaire with 3 photos picked straight from the camera roll, reserve a date, then tap "Add to calendar."
2. Android, Chrome: same steps, including one photo taken with "High efficiency" or HEIF turned on (Samsung camera settings).
3. Check that the owner email arrived with working photo links, and that the lead and photos appear in admin.
4. In Events Manager → Test events, check that Lead and Schedule each show as deduplicated.
5. In admin, release the test booking and delete nothing else.

---

## 7. File map

```
pool-booking/
  config/site.js            business details, months, scheduling defaults
  config/service-zips.json  service area ZIP codes
  views/index.html          landing page: copy, CSS, placeholders
  public/app.js             questionnaire, photo compression, scheduler, Pixel
  public/admin.html, admin.js  admin page
  src/schedule.js           scheduling engine (pure functions)
  src/calendar.js           database calendar, locked booking, admin actions
  src/app.js                HTTP routes, validation, admin API, CSV
  src/mail.js               email templates and Resend client
  src/meta.js               Conversions API
  src/storage.js            R2 or local disk
  src/reminders.js          48-hour reminder logic
  src/schema.sql            database tables
  scripts/                  migrate, send-reminders
  test/                     unit, database, API, browser and Lighthouse tests
  render.yaml               Render Blueprint
```

## 8. Security notes

- Admin login uses an HttpOnly, SameSite=Strict, Secure cookie that lasts 14 days. Login attempts are rate limited.
- Photos are never public. Links are signed and expire: 60 days in emails, 1 day in admin, 30 days in CSV.
- Uploads must be JPEG and at most 6 MB. The browser converts every photo first. Form submissions and uploads are rate limited per IP, and a hidden honeypot field drops bot submissions.
- The CSV export escapes values that a spreadsheet would run as formulas.
- The Content Security Policy allows `unsafe-eval`, because the HEIC decoder needs it, and inline scripts, because the Pixel snippet needs them.
