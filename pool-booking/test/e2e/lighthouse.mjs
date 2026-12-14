// Lighthouse mobile audit of the landing page. Usage: npm run lighthouse
// Needs Chrome or Chromium; set CHROME_PATH if it is not found automatically.
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PORT = 3101;
const DB = process.env.TEST_DATABASE_URL || 'postgres://pool:pool@localhost/pool_test';
const out = path.join(root, 'test-results', 'lighthouse.json');
fs.mkdirSync(path.dirname(out), { recursive: true });

const server = spawn(process.execPath, ['src/index.js'], {
  cwd: root, stdio: 'ignore',
  env: { ...process.env, DATABASE_URL: DB, PORT: String(PORT), LOG_LEVEL: 'warn', SESSION_SECRET: 'lh', NODE_ENV: 'test', META_PIXEL_ID: process.env.META_PIXEL_ID || '' },
});
for (let i = 0; i < 50; i += 1) {
  try { if ((await fetch(`http://localhost:${PORT}/healthz`)).ok) break; } catch {}
  await new Promise((r) => setTimeout(r, 200));
}
const bin = process.env.LIGHTHOUSE_BIN || 'npx';
const PATHS = (process.env.LH_PATHS || '/,/pool-renovation/,/concrete/estimate/,/pool-resurfacing-special/').split(',');
let worst = 100;
for (const p of PATHS) {
  const args = [...(bin === 'npx' ? ['--yes', 'lighthouse@12'] : []), `http://localhost:${PORT}${p}`,
    '--only-categories=performance,accessibility,best-practices,seo', '--output=json', `--output-path=${out}`,
    '--chrome-flags=--headless=new --no-sandbox', '--quiet'];
  const r = spawnSync(bin, args, { stdio: 'inherit', env: process.env });
  if (r.status !== 0) { server.kill(); process.exit(r.status || 1); }
  const rep = JSON.parse(fs.readFileSync(out, 'utf8'));
  const score = (k) => Math.round(rep.categories[k].score * 100);
  worst = Math.min(worst, score('performance'));
  console.log(`${p}  performance ${score('performance')}, accessibility ${score('accessibility')}, best practices ${score('best-practices')}, SEO ${score('seo')} | LCP ${rep.audits['largest-contentful-paint'].displayValue}, TBT ${rep.audits['total-blocking-time'].displayValue}, CLS ${rep.audits['cumulative-layout-shift'].displayValue}`);
}
server.kill();
process.exit(worst >= 85 ? 0 : 1);
