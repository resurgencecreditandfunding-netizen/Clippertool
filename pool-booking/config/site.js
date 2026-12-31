// Business details and scheduling defaults.
// Change these values, then restart the server. See README "Settings reference".

export const SITE = {
  businessName: 'Revive Services of Central Florida',
  phoneDisplay: '321-304-0312',
  phoneE164: '+13213040312',
  email: 'reviveservices23@gmail.com',
  domain: 'reviveservicesflorida.com',
  url: 'https://reviveservicesflorida.com', // canonical site address; PUBLIC_URL overrides it
  hours: 'Monday to Friday, 8:00 AM to 5:00 PM. Saturday, 8:00 AM to 1:00 PM',
  experience: 'More than 20 years in pool and construction work',
  // Google Business Profile. googleReviews opens the profile, googleWriteReview opens the review form.
  googleReviews: 'https://g.page/r/CfX5vq9PESu5EBE',
  googleWriteReview: 'https://g.page/r/CfX5vq9PESu5EBE/review',
  // Optional. Leave empty to hide every license mention. If you add one, it shows in the footer,
  // trust row, about page and emails. Never claim a license you do not hold.
  license: '',
  timezone: 'America/New_York',
  // Shown in emails and on the confirmation screen.
  callbackWindow: 'within minutes during business hours, or the next business day after hours',
};

// The $3,999 pool resurfacing special (/pool-resurfacing-special/). Pool renovation was retired
// for 2027: while this is false the page redirects to the home page and takes no new bookings.
// Bookings already made keep their emails and reminders. Set true, or set POOL_SPECIAL=on in
// the Render environment, to bring the page back.
export const POOL_SPECIAL_ON = false;

// Old addresses that moved or were retired. Each one redirects (301) so old ads, links,
// yard signs and search results still land on a real page.
export const REDIRECTS = {
  '/pool-renovation/': '/',
  '/pool-renovation/estimate/': '/contact/',
  '/pool-renovation/thank-you/': '/',
  '/projects/port-orange-pool-spa-renovation/': '/projects/',
};

// The three promo calendars. Order matters: it is the order shown on the page.
export const MONTHS = [
  { key: '2027-01', label: 'January' },
  { key: '2027-02', label: 'February' },
  { key: '2027-03', label: 'March' },
];

// Defaults used until you save a month in admin. Admin changes are stored in
// the database and take priority over these values.
//   pattern:     3 = Mon/Wed/Fri, 2 = Tue/Thu, 1 = single day (singleDay), 0 = blocked
//   singleDay:   1 = Monday ... 5 = Friday (used only when pattern is 1)
//   blockPercent: share of pattern days the system blocks (0 to 100)
//   visibleWeeks: how many upcoming weeks of the month are open for booking
//   releaseThreshold: when open dates in the released weeks drop below this
//                     number, the next week opens automatically
//   minLeadDays: dates closer than this many days from today cannot be booked
// Hard limits on jobs, for every booking path, customer and admin alike.
export const MAX_JOBS_PER_MONTH = 12;
export const MAX_JOBS_PER_WEEK = 3; // Monday to Sunday

export const MONTH_DEFAULTS = {
  '2027-01': { pattern: 3, manualBlocks: ['2027-01-01'] }, // New Year's Day
  '2027-02': { pattern: 2 },
  '2027-03': { pattern: 2 },
};

export const BASE_MONTH_CONFIG = {
  pattern: 2,
  singleDay: 3,
  blockPercent: 0,
  blockSeed: '', // empty means "use the month key", which keeps the choice stable
  manualBlocks: [],
  manualUnblocks: [],
  weekOverrides: {}, // { "2027-01-11": { pattern: 1, singleDay: 2 } }
  shownDates: 7, // dates customers see per month, booked ones included. 0 = no cap, use the release rules
  visibleWeeks: 2,
  releaseThreshold: 2,
  releaseOn: {}, // { "2027-01-18": "2027-01-04" } week start -> date it opens
  releasedHighWater: 0, // managed by the system; reset in admin
  minLeadDays: 5, // never below 5: the agreement visit is 3 days before the start date
};
