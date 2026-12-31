# Revive Services of Central Florida: website, estimate funnels and booking system

This app runs all of **reviveservicesflorida.com**:

- **The business website.** Home, four service pages, six county pages, about, contact and privacy. Every page is built for search: unique titles and descriptions, structured data, a sitemap and fast mobile loading.
- **A 3-page estimate funnel per service:** service page, then estimate form, then thank-you page. Land Clearing, Total Demolition, Selective Demolition and Concrete each have their own.
- **The quartz resurfacing special** at `/pool-resurfacing-special/` (retired for 2027). Pool renovation is no longer offered: the page redirects to the home page and takes no new bookings, while bookings already made keep their emails and reminders. Old pool addresses redirect (see `REDIRECTS` in `config/site.js`). To bring it back, set `POOL_SPECIAL=on` in the Render environment. When it was on, it was the Facebook ad landing page. Visitors answer 8 short questions, upload 3 to 5 pool photos and reserve a start date in January, February or March 2027.

Every lead lands in one admin page and one database, and triggers one email alert.

## Website map

| Page | URL | Indexed |
|---|---|---|
| Home | `/` | yes |
| Service pages | `/land-clearing/`, `/demolition/`, `/selective-demolition/`, `/concrete/` | yes |
| Estimate forms (funnel step 2) | `/<service>/estimate/` | no (noindex) |
| Thank-you pages (funnel step 3) | `/<service>/thank-you/` | no (noindex) |
| Service areas | `/service-areas/` and `/service-areas/<county>-county/` for 6 counties | yes |
| About, Contact, Privacy | `/about/`, `/contact/`, `/privacy/` | yes |
| Resurfacing special (retired, redirects home) | `/pool-resurfacing-special/` | no |
| Sitemap, robots | `/sitemap.xml`, `/robots.txt` | |

**How each funnel works.** The service page answers search questions and pushes to "Get a free estimate." The estimate page has no menu, so there is nothing to click away to. It asks one question per screen, easiest first: the service questions, then ZIP, then optional photos (HEIC works), then contact details. After a submission is stored, the visitor lands on the thank-you page. That page fires the Meta **Lead** event once, with the same event ID the server sends through the Conversions API. A refresh does not fire it again.

**Where to edit the website.**
- Service copy, FAQs and form questions: `config/services.js`. The server checks answers against this same file, so changing an option there is the whole change.
- County notes: `config/areas.js`. City lists come from the ZIP file.
- Home, about, contact, privacy layouts and the shared design: `src/site/render.js`. Colors are at the top of `CSS`: black `#0b0b0b`, white, forest green `#1f5c35`.
- Phone, email, hours, license, experience line: `config/site.js`.
- Logo, favicon and social share image: `public/img/` (`logo.png`, `favicon.svg`, `og.png` at 1200 x 630). Replace them with your real logo when you have one.

**Website leads in admin.** Open `/admin` → **Website leads**. Filter by service and status, see answers and photos, set the status (new, contacted, quoted, won, lost), keep notes, and export CSV. Tracking status from new to won shows which service and which ad actually pays.

## SEO launch steps (do these in week 1)

1. **Domain:** in Render → Settings → Custom Domains, add `reviveservicesflorida.com` and `www.reviveservicesflorida.com`, and set the DNS records Render shows at your registrar. The app sends `www` to the bare domain with a 301 redirect, so search engines see one version of every page.
2. **Google Search Console:** add the domain property, verify it with a DNS record, and submit `https://reviveservicesflorida.com/sitemap.xml`.
3. **Google Business Profile:** this drives most local contractor leads, more than the website. Set it up as a service-area business covering the six counties. Use the same name, phone and website as the site. List the four services. Ask every finished customer for a review.
4. **Bing Webmaster Tools:** import from Search Console with one click.
5. **Content that ranks:** replace every `PLACEHOLDER` with real details. The biggest gains come from real project photos with captions that name the city ("Pool deck replacement in Sanford") and a short write-up of a real job on each county page.
6. **Email address:** the site shows `reviveservices23@gmail.com`. An address on your own domain, such as `estimates@reviveservicesflorida.com`, looks more established and is worth setting up later. Change it in `config/site.js`.

- **App:** Node.js (Fastify). The landing page is plain HTML, CSS and JavaScript with no framework, so it loads fast in the Facebook in-app browser.
- **Data:** Postgres. Bookings are protected by a database lock and a unique index, so one slot can never hold two jobs.
- **Photos:** Compressed in the browser (HEIC included), then stored on the Render persistent disk.
- **Email:** Sent from the business Gmail account. The owner gets an instant alert. The customer gets a confirmation and a 48-hour reminder.
- **Tracking:** Meta Pixel plus the Conversions API, deduplicated with shared event IDs. UTM parameters are saved with each lead.
- **Hosting:** Render: one web service, one Postgres database and one daily cron job.

---

## 1. Before launch checklist

Fill in every item. Search the code for `PLACEHOLDER` to find them all.

| What | Where |
|---|---|
| License number (optional; empty hides it everywhere) | `config/site.js` → `license` |
| Hours and experience line | `config/site.js` → `hours`, `experience` |
| Website placeholders: project photos, reviews, about story, insurance, service details marked PLACEHOLDER | `config/services.js`, `src/site/render.js` |
| Consent wording under each form | `src/site/render.js` → `estimateForm` |
| Privacy policy review and date | `src/site/render.js` → `privacyPage` |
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

1. **Gmail app password** (email):
   1. Sign in to reviveservices23@gmail.com → Google Account → Security → turn on 2-Step Verification.
   2. Search "App passwords" in the Google Account, create one named `Website`, and copy the 16 characters.
   3. Paste it into Render as `GMAIL_APP_PASSWORD` on the web service and the reminder job. Nowhere else.
   4. Gmail allows about 500 emails a day, far more than this site sends.
2. **Photos** need nothing: `render.yaml` attaches a 1 GB persistent disk (about $0.25 a month) so photos survive restarts and updates.
3. **Render:**
   1. New → Blueprint → pick this repository. Render reads `pool-booking/render.yaml` and creates the database, the web service and the reminder job.
   2. Fill in the values it asks for (section 4).
   3. After the first deploy, open `https://<your-service>.onrender.com/admin` and log in with `ADMIN_PASSWORD`.
   4. Point your domain at the service: Settings → Custom Domains. See "SEO launch steps" above.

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

Without `GMAIL_APP_PASSWORD`, emails print to the terminal. Photos are saved in `data/uploads/`.

---

## 4. Settings reference

### Environment variables (Render → your service → Environment)

| Variable | Required | What it does |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection. Render fills this in from the Blueprint. |
| `ADMIN_PASSWORD` | yes | Password for `/admin`. Use 16 or more characters. |
| `SESSION_SECRET` | yes | Signs admin logins and photo links. Render generates it. If you change it, everyone is logged out and old photo links in emails stop working. |
| `PUBLIC_URL` | yes | `https://reviveservicesflorida.com`. Used for canonical URLs, the sitemap and email links. Preset in `render.yaml`. |
| `CANONICAL_HOST` | yes | `reviveservicesflorida.com`. Requests to `www.` get a 301 redirect here. Preset in `render.yaml`. |
| `GMAIL_ADDRESS` | yes | Gmail account that sends the emails. Preset to `reviveservices23@gmail.com`. |
| `GMAIL_APP_PASSWORD` | yes | Gmail app password (section 2). Keep it secret. Without it, emails only print to the log. |
| `OWNER_EMAIL` | yes | Who gets new-lead alerts. Preset to `reviveservices23@gmail.com`. Separate several addresses with commas. |
| `REPLY_TO` | no | Where customer replies go. Default: `GMAIL_ADDRESS`. |
| `UPLOAD_DIR` | yes in production | Photo folder. Preset to the persistent disk, `/var/data/uploads`. |
| `META_PIXEL_ID` | for ads | Your Pixel ID. Empty means no Pixel and no Conversions API. |
| `META_CAPI_TOKEN` | for ads | Conversions API access token (section 6). Keep it secret. |
| `META_TEST_EVENT_CODE` | no | Sends server events to Events Manager → Test events. Remove it after testing. |
| `META_API_VERSION` | no | Graph API version. Default `v21.0`. |

The reminder cron job needs `DATABASE_URL`, `GMAIL_ADDRESS` and `GMAIL_APP_PASSWORD` as well.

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
npm test            # 50 tests: website SEO and funnels, scheduling rules, booking race, API (needs Postgres)
npm run test:e2e    # browser runs on emulated iPhone 13 and Pixel 7: all 4 service funnels and the resurfacing booking, with real HEIC files
npm run lighthouse  # mobile Lighthouse on home, a service page, an estimate page and the special; fails below 85
```

Tests use `TEST_DATABASE_URL` (default `postgres://pool:pool@localhost/pool_test`) and **erase that database**. Never point it at production.

What is covered for the website:
- **Every indexable page:** a title of 65 characters or fewer, a description of 70 to 165 characters, both unique across the site, a canonical URL, exactly one H1, an Open Graph image, valid structured data, no em dashes, no leftover template tokens.
- **Service pages** carry GeneralContractor, Service, FAQPage and BreadcrumbList structured data.
- **Funnel pages** are noindex and stay out of the sitemap. Every indexable page is in it.
- **Every form question** in `config/services.js` renders and is validated on the server.
- **Redirects:** a missing trailing slash and the `www` host both get a 301. Unknown URLs get a 404 page.
- **Each service funnel** stores the inquiry, emails you and the customer, and sends a Lead event to the Conversions API with the same ID the browser uses. UTM tags are stored.
- **The browser run** completes all four funnels on phones. Lead fires once on the thank-you page, never on page view, and not again on refresh.
- **Admin website leads:** listing, status, notes and CSV export with formula escaping.

What is covered for the resurfacing special:
- **Patterns:** 3/2/1/0 slots per week, monthly defaults, single-week overrides.
- **Blocking:** percentage count, stability across runs, a new seed reshuffles, a higher percentage keeps earlier blocks, manual block, unblock and swap, New Year's Day.
- **Phased release:** N visible weeks, counting from the current week, threshold release (including past fully blocked weeks), date release, and weeks staying open after a booking is released.
- **Booking:** 20 simultaneous requests for one date give exactly one booking. The database refuses a duplicate even without the app check. Blocked, unreleased, non-pattern, too-soon and out-of-month dates are refused. One active booking per lead. Out-of-area leads cannot book.
- **Admin:** confirm, reschedule, release (the slot reopens unless the day is blocked), book for a lead, login required, CSV export with formula escaping.
- **Notifications and tracking:** owner email with answers and photo links, customer emails, the 48-hour reminder sent exactly once, shared Pixel and Conversions API event IDs, hashed user data, Lead refused from the page-view endpoint, UTM storage.
- **Uploads:** 3 to 5 photos required, non-JPEG refused, tampered or unsigned photo links refused. The browser test uploads two real iPhone-style HEIC files (4032 x 3024, one with EXIF rotation) and one JPEG. It checks that each upload is a JPEG no larger than 1600 px and that the rotated photo comes out upright.

Results at handoff: 50/50 tests pass. All browser flows pass on emulated iPhone 13 and Pixel 7. On mobile, Lighthouse scores 100 for performance, accessibility, best practices and SEO on the home page, a service page and the special. Estimate pages also score 100 on everything except SEO. Their SEO score is lower only because those pages are deliberately noindex. Pages show LCP of 1.1 to 1.4 s and CLS of 0.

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
  config/services.js        the 4 services: copy, FAQs, estimate form questions
  config/areas.js           county pages
  src/site/render.js        website pages, design (CSS), structured data
  src/site/index.js         builds all pages, sitemap.xml, robots.txt
  src/inquiries.js          estimate request validation and labels
  public/site.js            website tracking and estimate form stepper
  public/photos.js          shared photo compression (HEIC included)
  config/service-zips.json  service area ZIP codes
  views/index.html          resurfacing special landing page: copy, CSS, placeholders
  public/app.js             questionnaire, photo compression, scheduler, Pixel
  public/admin.html, admin.js  admin page
  src/schedule.js           scheduling engine (pure functions)
  src/calendar.js           database calendar, locked booking, admin actions
  src/app.js                HTTP routes, validation, admin API, CSV
  src/mail.js               email templates and Gmail sender
  src/meta.js               Conversions API
  src/storage.js            disk (or Cloudflare R2 if R2_* is set)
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

## Adding job photos

Job photos live in `public/img/work/` in three widths. Describe each one in `config/projects.js` (alt text, caption), then reference it from a project, `SERVICE_PHOTOS` or `OFFER_HERO`. Convert a phone photo with:

```
for w in 480 720 960; do convert IMG_1234.jpg -auto-orient -strip -resize ${w}x -quality 60 public/img/work/my-photo-$w.webp; done
```

`-strip` removes GPS location and camera data. Never skip it: phone photos record the customer's address. The site tests fail if an image still has metadata.

## Google reviews

`SITE.googleReviews` and `SITE.googleWriteReview` in `config/site.js` hold the Google Business Profile links. The homepage and the resurfacing special link to them. After each finished job, text the customer the review link (`https://g.page/r/CfX5vq9PESu5EBE/review`). To quote reviews on the site, copy them word for word with the customer's first name and city. Never publish invented reviews.
