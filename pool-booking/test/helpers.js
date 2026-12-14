import { createPool, migrate } from '../src/db.js';
import { buildApp } from '../src/app.js';
import { createMailer } from '../src/mail.js';
import { createMeta } from '../src/meta.js';
import { createStorage } from '../src/storage.js';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

export const TEST_DB = process.env.TEST_DATABASE_URL || 'postgres://pool:pool@localhost/pool_test';
export const TODAY = '2026-12-14';

export async function freshDb() {
  const db = createPool(TEST_DB);
  await migrate(db);
  await db.query('truncate bookings, leads, settings cascade');
  return db;
}

let n = 0;
export async function insertLead(db, over = {}) {
  n += 1;
  const { rows } = await db.query(
    `insert into leads (token, month, option, condition, zip, county, in_service_area, photos, name, phone, email, address, wants_estimate)
     values ($1, $2, 'resurface', 'stains', $3, 'Orange', $4, '[]', $5, '4075550100', $6, '1 Main St', false) returning *`,
    [over.token || 'tok' + n, over.month || '2027-03', over.zip || '32801', over.inArea ?? true, 'Test Person ' + n, `t${n}@example.com`],
  );
  return rows[0];
}

const silent = { info() {}, warn() {}, error() {} };
export async function makeApp(db, envOver = {}) {
  const env = {
    NODE_ENV: 'test', SESSION_SECRET: 'test-secret', ADMIN_PASSWORD: 'pw-test', OWNER_EMAIL: 'owner@example.com',
    FAKE_TODAY: TODAY, PUBLIC_URL: 'https://pool.example.com', META_PIXEL_ID: '111', UPLOAD_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'up-')),
    ...envOver,
  };
  const mailer = createMailer(env, { log: silent });
  const meta = createMeta(env, { log: silent });
  const app = await buildApp({ db, storage: createStorage(env), mailer, meta, env });
  return { app, mailer, meta, env };
}

// Smallest valid JPEG-looking payload the server accepts (starts with FFD8, >1000 bytes).
export const fakeJpeg = () => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(2000, 7)]);
