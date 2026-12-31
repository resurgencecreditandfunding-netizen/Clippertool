import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, makeApp, fakeJpeg } from './helpers.js';
import { SERVICES } from '../config/services.js';
import { AREAS } from '../config/areas.js';
import { PROJECTS } from '../config/projects.js';
import fs from 'node:fs';

let db; let ctx;
before(async () => { db = await freshDb(); ctx = await makeApp(db, { CANONICAL_HOST: 'reviveservicesflorida.com' }); });
after(async () => { await ctx.app.close(); await db.end(); });
beforeEach(async () => {
  await db.query('truncate inquiries');
  ctx.mailer.outbox.length = 0; ctx.meta.sent.length = 0;
});

const get = (url, headers) => ctx.app.inject({ url, headers });
const json = (r) => JSON.parse(r.payload);
const decode = (s) => s && s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const one = (html, re) => decode((html.match(re) || [])[1]);
const all = (html, re) => [...html.matchAll(re)].map((m) => m[1]);

const INDEXABLE = ['/', ...SERVICES.map((s) => `/${s.slug}/`), '/service-areas/', ...AREAS.map((a) => `/service-areas/${a.slug}/`), '/projects/', ...PROJECTS.map((p) => `/projects/${p.slug}/`), '/about/', '/contact/', '/privacy/'];
const FUNNEL = SERVICES.flatMap((s) => [`/${s.slug}/estimate/`, `/${s.slug}/thank-you/`]).concat('/contact/thank-you/');

test('every indexable page has unique SEO essentials', async () => {
  const titles = new Set(); const descs = new Set();
  for (const p of INDEXABLE) {
    const r = await get(p);
    assert.equal(r.statusCode, 200, p);
    const html = r.payload;
    const title = one(html, /<title>([^<]+)<\/title>/);
    const desc = one(html, /<meta name="description" content="([^"]+)"/);
    assert.ok(title && title.length <= 65, `${p} title length ${title?.length}: ${title}`);
    assert.ok(desc && desc.length >= 70 && desc.length <= 165, `${p} description length ${desc?.length}`);
    assert.ok(!titles.has(title), `duplicate title ${title}`); titles.add(title);
    assert.ok(!descs.has(desc), `duplicate description on ${p}`); descs.add(desc);
    assert.equal(one(html, /<link rel="canonical" href="([^"]+)"/), `https://pool.example.com${p}`);
    assert.match(html, /<meta name="robots" content="index, follow/);
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1, `${p} needs exactly one h1`);
    assert.match(html, /property="og:image"/);
    for (const block of all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(block);
    assert.ok(!/—/.test(html), `${p} has an em dash`);
    assert.ok(!html.includes('{{'), `${p} has a template token`);
  }
});

test('service pages carry Service, FAQ and breadcrumb structured data', async () => {
  for (const s of SERVICES) {
    const html = (await get(`/${s.slug}/`)).payload;
    const types = all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map((b) => JSON.parse(b)['@type']);
    assert.deepEqual(types.sort(), ['BreadcrumbList', 'FAQPage', 'GeneralContractor', 'Service']);
    assert.match(html, new RegExp(`href="/${s.slug}/estimate/"`));
  }
  const biz = JSON.parse(all((await get('/')).payload, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)[0]);
  assert.equal(biz.telephone, '+1-321-304-0312');
  assert.equal(biz.email, 'reviveservices23@gmail.com');
  assert.equal(biz.areaServed.length, 6);
});

test('funnel pages are noindex and stay out of the sitemap', async () => {
  const sm = (await get('/sitemap.xml')).payload;
  for (const p of FUNNEL) {
    const r = await get(p);
    assert.equal(r.statusCode, 200, p);
    assert.match(r.payload, /<meta name="robots" content="noindex, follow">/, p);
    assert.ok(!sm.includes(`${p}<`), `${p} must not be in the sitemap`);
  }
  for (const p of INDEXABLE) assert.ok(sm.includes(`<loc>https://pool.example.com${p}</loc>`), `${p} missing from sitemap`);
  assert.ok(!sm.includes('/pool-resurfacing-special/'), 'the retired pool special stays out of the sitemap');
  assert.ok(!sm.includes('/pool-renovation/'));
  const robots = (await get('/robots.txt')).payload;
  assert.match(robots, /Sitemap: https:\/\/pool\.example\.com\/sitemap\.xml/);
  assert.match(robots, /Disallow: \/admin/);
});

test('estimate pages render every question from the service config', async () => {
  for (const s of SERVICES) {
    const html = (await get(`/${s.slug}/estimate/`)).payload;
    for (const f of s.form.fields) {
      assert.match(html, new RegExp(`data-field="${f.id}"`));
      for (const [v] of f.options) assert.ok(html.includes(`name="${f.id}" value="${v}"`), `${s.slug}.${f.id}=${v}`);
    }
    assert.match(html, /data-thanks="\/[a-z-]+\/thank-you\/"/);
    assert.ok(!html.includes('class="nav"'), 'funnel pages hide the main navigation');
  }
});

test('redirects: no trailing slash, www host; 404 page', async () => {
  let r = await get('/concrete');
  assert.equal(r.statusCode, 301); assert.equal(r.headers.location, '/concrete/');
  r = await get('/pool-resurfacing-special?utm_source=fb');
  assert.equal(r.statusCode, 301); assert.equal(r.headers.location, '/pool-resurfacing-special/?utm_source=fb');
  // Pool renovation was retired: old pool addresses redirect and keep tracking tags
  r = await get('/pool-resurfacing-special/?utm_source=fb');
  assert.equal(r.statusCode, 301); assert.equal(r.headers.location, '/?utm_source=fb');
  for (const [from, to] of [['/pool-renovation/', '/'], ['/pool-renovation/estimate/', '/contact/'], ['/pool-renovation', '/pool-renovation/'], ['/projects/port-orange-pool-spa-renovation/', '/projects/']]) {
    r = await get(from);
    assert.equal(r.statusCode, 301, from); assert.equal(r.headers.location, to, from);
  }
  r = await get('/about/', { host: 'www.reviveservicesflorida.com' });
  assert.equal(r.statusCode, 301); assert.equal(r.headers.location, 'https://reviveservicesflorida.com/about/');
  r = await get('/', { host: 'www.reviveservicesflorida.com' });
  assert.equal(r.statusCode, 301);
  r = await get('/no-such-page/');
  assert.equal(r.statusCode, 404); assert.match(r.payload, /Page not found/);
  assert.equal((await get('/api/nope')).statusCode, 404);
});

async function photos(n) {
  const keys = [];
  for (let i = 0; i < n; i += 1) {
    const r = await ctx.app.inject({ method: 'POST', url: '/api/photos', headers: { 'content-type': 'image/jpeg' }, payload: fakeJpeg() });
    keys.push(json(r).key);
  }
  return keys;
}
const contact = { name: 'Sam Rivera', phone: '321 555 0101', email: 'Sam@Example.com', address: '12 Oak St, Sanford', contactPref: 'text' };

test('each service funnel stores an inquiry, emails both sides and sends a deduplicated Lead', async () => {
  const answersFor = (s) => Object.fromEntries(s.form.fields.map((f) => [f.id, f.type === 'multi' ? [f.options[0][0], f.options[1][0]] : f.options[0][0]]));
  for (const s of SERVICES) {
    const r = await ctx.app.inject({ method: 'POST', url: '/api/inquiries', payload: {
      service: s.slug, answers: answersFor(s), zip: '32771', photos: await photos(2), ...contact,
      utm: { utm_source: 'google', utm_campaign: s.slug }, pageUrl: `https://pool.example.com/${s.slug}/estimate/`,
    } });
    assert.equal(r.statusCode, 200, r.payload);
    const { id, eventId } = json(r);
    assert.equal(eventId, `lead.${id}`);
    const lead = ctx.meta.sent.find((e) => e.event_id === eventId);
    assert.equal(lead.event_name, 'Lead');
    assert.equal(lead.custom_data.content_category, s.slug);
  }
  const { rows } = await db.query('select * from inquiries order by created_at');
  assert.equal(rows.length, 4);
  assert.equal(rows[0].county, 'Seminole');
  assert.equal(rows[0].in_service_area, true);
  assert.equal(rows[3].utm.utm_campaign, 'concrete');
  const owner = ctx.mailer.outbox.filter((m) => m.to === 'owner@example.com');
  assert.equal(owner.length, 4);
  assert.match(owner[0].subject, /NEW ESTIMATE REQUEST: Land Clearing, Sam Rivera/);
  assert.match(owner[0].text, /You are the: Home builder/);
  assert.match(owner[0].text, /What do you need done: Tree removal, Stump removal/);
  assert.equal((owner[0].text.match(/\/p\/uploads\//g) || []).length, 2);
  assert.equal(ctx.mailer.outbox.filter((m) => m.to === 'sam@example.com').length, 4);
});

test('inquiry validation follows the service config', async () => {
  const bad = await ctx.app.inject({ method: 'POST', url: '/api/inquiries', payload: {
    service: 'concrete', answers: { project: 'spaceship', size: 'unsure' }, zip: '123', photos: [], name: 'x', phone: '1', email: 'no',
  } });
  assert.equal(bad.statusCode, 400);
  assert.deepEqual(json(bad).fields.sort(), ['address', 'email', 'existing', 'finish', 'name', 'phone', 'project', 'timeline', 'zip']);
  assert.equal((await ctx.app.inject({ method: 'POST', url: '/api/inquiries', payload: { service: 'roofing' } })).statusCode, 400);
  const six = await photos(6);
  const tooMany = await ctx.app.inject({ method: 'POST', url: '/api/inquiries', payload: {
    service: 'general', answers: { service: 'other' }, zip: '32801', photos: six, ...contact,
  } });
  assert.deepEqual(json(tooMany).fields, ['photos']);
});

test('contact form: address optional, out-of-area still captured', async () => {
  const r = await ctx.app.inject({ method: 'POST', url: '/api/inquiries', payload: {
    service: 'general', answers: { service: 'demolition' }, zip: '33101', photos: [], ...contact, address: '', message: 'Old shed to remove.',
  } });
  assert.equal(r.statusCode, 200, r.payload);
  const row = (await db.query('select * from inquiries')).rows[0];
  assert.equal(row.in_service_area, false);
  assert.match(ctx.mailer.outbox[0].subject, /OUT OF AREA REQUEST: General inquiry/);
});

test('honeypot inquiries are dropped', async () => {
  const r = await ctx.app.inject({ method: 'POST', url: '/api/inquiries', payload: { service: 'concrete', company: 'bot' } });
  assert.equal(r.statusCode, 200);
  assert.equal((await db.query('select count(*)::int n from inquiries')).rows[0].n, 0);
});

test('admin inquiries: list, status, notes, CSV', async () => {
  await ctx.app.inject({ method: 'POST', url: '/api/inquiries', payload: {
    service: 'selective-demolition', answers: { scope: ['kitchen'], property: 'house', occupied: 'vacant', role: 'owner', timeline: 'asap' },
    zip: '32801', photos: [], ...contact, name: '=CMD()',
  } });
  assert.equal((await get('/api/admin/inquiries')).statusCode, 401);
  const login = await ctx.app.inject({ method: 'POST', url: '/api/admin/login', payload: { password: 'pw-test' } });
  const cookie = login.headers['set-cookie'].split(';')[0];
  const list = json(await get('/api/admin/inquiries', { cookie }));
  assert.equal(list.inquiries.length, 1);
  const inq = list.inquiries[0];
  assert.equal(inq.status, 'new');
  assert.ok(inq.rows.some(([k, v]) => k === 'What needs to come out' && v === 'Kitchen'));
  let r = await ctx.app.inject({ method: 'POST', url: `/api/admin/inquiries/${inq.id}`, headers: { cookie }, payload: { status: 'quoted', notes: 'Sent quote' } });
  assert.equal(json(r).status, 'quoted');
  r = await ctx.app.inject({ method: 'POST', url: `/api/admin/inquiries/${inq.id}`, headers: { cookie }, payload: { status: 'bogus' } });
  assert.equal(r.statusCode, 400);
  const csv = await get('/api/admin/inquiries.csv', { cookie });
  assert.match(csv.payload, /Selective Demolition,quoted/);
  assert.match(csv.payload, /'=CMD\(\)/);
});

test('job photos: every image exists, has alt text and size, and carries no GPS or camera data', async () => {
  const seen = new Set();
  for (const p of INDEXABLE) {
    const html = (await get(p)).payload;
    for (const tag of html.match(/<img [^>]+>/g) || []) {
      assert.match(tag, / alt="[^"]{15,}"/, `${p}: ${tag}`);
      assert.match(tag, / width="\d+" height="\d+"/, `${p}: ${tag}`);
      for (const url of [...tag.matchAll(/(\/img\/work\/[\w-]+\.webp)/g)].map((m) => m[1])) seen.add(url);
    }
  }
  assert.ok(seen.size >= 12, `only ${seen.size} photo files referenced`);
  for (const url of seen) {
    const r = await get(url);
    assert.equal(r.statusCode, 200, url);
    const buf = fs.readFileSync(new URL(`../public${url}`, import.meta.url));
    assert.ok(!buf.includes('EXIF') && !buf.includes('XMP '), `${url} still has metadata`);
  }
  const home = (await get('/')).payload;
  assert.match(home, /href="\/projects\/"/);
  assert.doesNotMatch(home, /PLACEHOLDER: demolition and concrete/);
  assert.match(home, /Jayson S\., Google review/);
  assert.doesNotMatch(home, /License #|Licensed contractor|\[NUMBER\]/);
  assert.match(home, /https:\/\/g\.page\/r\/CfX5vq9PESu5EBE/);
  // No pool work shown anywhere on the site now that pool renovation is retired
  for (const p of INDEXABLE) assert.doesNotMatch((await get(p)).payload, /\/img\/work\/pool-/, `${p} shows a pool photo`);
  const land = (await get('/land-clearing/')).payload;
  assert.match(land, /<h2>Who we clear for<\/h2>/);
  assert.match((await get('/land-clearing/estimate/')).payload, /Lot address, parcel ID, or subdivision and lot number/);
  const county = (await get('/service-areas/volusia-county/')).payload;
  assert.match(county, /Recent work in Volusia County/);
});

test('every form carries the call and email consent notice and offers no text option', async () => {
  const pages = [...SERVICES.map((s) => `/${s.slug}/estimate/`), '/contact/'];
  for (const url of pages) {
    const html = (await get(url)).payload;
    assert.match(html, /agree that Revive Services[^<]* may call you at the number you gave and email you/, url);
    assert.ok(!/value="text"/i.test(html), `${url} has no text-message option`);
  }
});
