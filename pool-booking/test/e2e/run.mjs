// Browser end-to-end test: full questionnaire, real HEIC uploads, booking.
// Runs on emulated iPhone and Android Chrome (Chromium engine; see README for
// the manual Safari check). Usage: npm run test:e2e
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const fx = (f) => path.join(root, 'test', 'fixtures', f);
const DB = process.env.TEST_DATABASE_URL || 'postgres://pool:pool@localhost/pool_test';
const PORT = 3100;
const shots = process.env.SHOTS_DIR || path.join(root, 'test-results');
fs.mkdirSync(shots, { recursive: true });

const db = new pg.Pool({ connectionString: DB });
const upload = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-up-'));

async function startServer() {
  const proc = spawn(process.execPath, ['src/index.js'], {
    cwd: root,
    env: { ...process.env, DATABASE_URL: DB, PORT: String(PORT), FAKE_TODAY: '2026-12-14', UPLOAD_DIR: upload, PUBLIC_URL: `http://localhost:${PORT}`, SESSION_SECRET: 'e2e', ADMIN_PASSWORD: 'e2e', META_PIXEL_ID: '999', LOG_LEVEL: 'warn', NODE_ENV: 'test' },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  for (let i = 0; i < 50; i += 1) {
    try { if ((await fetch(`http://localhost:${PORT}/healthz`)).ok) return proc; } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('server did not start');
}

function jpegSize(buf) {
  for (let i = 2; i < buf.length;) {
    if (buf[i] !== 0xff) return null;
    const m = buf[i + 1]; const len = buf.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xc3) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return null;
}

async function runFlow(browser, deviceName, email) {
  const ctx = await browser.newContext({ ...devices[deviceName] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/facebook|ERR_|net::/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  // The sandbox has no route to Facebook; serve nothing so fbq stays a queue we can inspect.
  await page.route(/facebook\.(net|com)/, (r) => r.fulfill({ status: 200, body: '' }));

  await page.goto(`http://localhost:${PORT}/?utm_source=facebook&utm_campaign=e2e&fbclid=CLICK1`);
  await page.screenshot({ path: path.join(shots, `${deviceName.replace(/\W+/g, '-')}-1-hero.png`) });
  const queued = () => page.evaluate(() => window.fbq.queue.map((a) => a[1]));
  const before = await queued();
  if (before.includes('Lead')) throw new Error('Lead fired on page view');

  await page.click('[data-cta=hero]');
  await page.click('[data-step=month].on [data-value="2027-01"]');
  await page.click('[data-step=option].on [data-value="resurface"]');
  await page.click('[data-step=condition].on [data-value="chipping"]');
  await page.fill('#len', '36'); await page.fill('#wid', '16');
  await page.waitForSelector('#sizeNote:not([hidden])');
  const note = await page.textContent('#sizeNote');
  if (!/above 450/.test(note)) throw new Error('size note missing for 576 sq ft: ' + note);
  await page.click('#sizeNext');
  await page.fill('#zip', '32789'); await page.click('#zipNext');
  await page.waitForSelector('[data-step=photos].on');
  if ((await queued()).includes('Lead')) throw new Error('Lead fired before submit');

  await page.setInputFiles('#file', [fx('pool-1.heic'), fx('pool-2-rotated.heic'), fx('pool-3.jpg')]);
  await page.waitForFunction(() => document.querySelector('#photoNext').textContent === 'Next', null, { timeout: 60000 });
  await page.screenshot({ path: path.join(shots, `${deviceName.replace(/\W+/g, '-')}-2-photos.png`) });
  await page.click('#photoNext');

  await page.fill('#name', 'Test Customer'); await page.fill('#phone', '407-555-0199');
  await page.fill('#email', email); await page.fill('#address', '1 Lake Dr, Winter Park');
  await page.click('#contactNext');
  await page.click('[data-path=book]');
  await page.waitForSelector('#sched:not([hidden]) .day.open');
  if (!(await queued()).includes('Lead')) throw new Error('Lead not fired after submit');
  await page.screenshot({ path: path.join(shots, `${deviceName.replace(/\W+/g, '-')}-3-calendar.png`), fullPage: false });
  const soon = await page.locator('.soonrow').count();
  if (soon < 1) throw new Error('expected "Opening soon" weeks');

  await page.locator('.day.open').first().click();
  await page.click('#bookBtn');
  await page.waitForSelector('#done:not([hidden]) #doneBooked:not([hidden])');
  await page.screenshot({ path: path.join(shots, `${deviceName.replace(/\W+/g, '-')}-4-confirmed.png`) });
  const q = await queued();
  if (!q.includes('Schedule')) throw new Error('Schedule not fired');
  const ids = await page.evaluate(() => window.fbq.queue.filter((a) => a[0] === 'track').map((a) => [a[1], a[3] && a[3].eventID]));
  const ics = await page.getAttribute('#icsLink', 'href');
  const icsRes = await page.request.get(`http://localhost:${PORT}${ics}`);
  if (!icsRes.ok() || !(await icsRes.text()).includes('BEGIN:VEVENT')) throw new Error('ICS download failed');
  if (errors.length) throw new Error('console errors: ' + errors.join(' | '));
  await ctx.close();
  return ids;
}

const server = await startServer();
let failed = false;
try {
  await db.query('truncate bookings, leads, settings cascade');
  const browser = await chromium.launch();
  for (const [device, email] of [['iPhone 13', 'iphone@example.com'], ['Pixel 7', 'android@example.com']]) {
    const ids = await runFlow(browser, device, email);
    const lead = (await db.query(`select * from leads where email = $1`, [email])).rows[0];
    const sizes = [];
    for (const k of lead.photos) sizes.push(jpegSize(fs.readFileSync(path.join(upload, k))));
    const rotated = sizes[1];
    if (!sizes.every((s) => s && Math.max(s.w, s.h) <= 1600)) throw new Error('photos not compressed: ' + JSON.stringify(sizes));
    if (!(rotated.h > rotated.w)) throw new Error('EXIF rotation not applied to HEIC: ' + JSON.stringify(rotated));
    if (lead.utm.utm_campaign !== 'e2e' || lead.utm.fbclid !== 'CLICK1') throw new Error('UTM not stored');
    const leadId = ids.find((x) => x[0] === 'Lead')[1];
    if (leadId !== lead.meta.leadEventId) throw new Error('Pixel and CAPI Lead ids differ');
    console.log(`PASS ${device}: photos ${JSON.stringify(sizes)}, pixel events ${ids.map((x) => x[0]).join(', ')}`);
  }
  // Admin page loads and logs in.
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:${PORT}/admin`);
  await page.fill('#pw', 'e2e'); await page.click('#loginForm button');
  await page.waitForSelector('#m-2027-01');
  await page.screenshot({ path: path.join(shots, 'admin-calendars.png'), fullPage: true });
  await page.click('header [data-tab=leads]');
  await page.waitForSelector('.lead img');
  await page.waitForFunction(() => [...document.querySelectorAll('.lead img')].every((i) => i.complete && i.naturalWidth > 0));
  await page.screenshot({ path: path.join(shots, 'admin-leads.png') });
  console.log('PASS admin: login, calendars, leads with photos');
  await browser.close();
} catch (e) {
  failed = true;
  console.error('FAIL', e.message);
} finally {
  server.kill();
  await db.end();
}
process.exit(failed ? 1 : 0);
