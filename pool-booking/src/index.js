import { buildApp } from './app.js';
import { createPool, migrate } from './db.js';
import { createMailer } from './mail.js';
import { createMeta } from './meta.js';
import { createStorage } from './storage.js';

const db = createPool();
await migrate(db);
const storage = createStorage();
const app = await buildApp({
  db,
  storage,
  mailer: createMailer(),
  meta: createMeta(),
  logger: { level: process.env.LOG_LEVEL || 'info' },
});
if (storage.kind === 'disk' && process.env.NODE_ENV === 'production') {
  app.log.warn('R2 is not configured: photos are stored on local disk and are lost on redeploy.');
}
await app.listen({ port: Number(process.env.PORT || 3000), host: '0.0.0.0' });
