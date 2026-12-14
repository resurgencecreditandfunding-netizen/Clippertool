import fs from 'node:fs';
import pg from 'pg';

// Return DATE columns as 'YYYY-MM-DD' strings instead of local-time Date objects.
pg.types.setTypeParser(1082, (v) => v);

export function createPool(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error('DATABASE_URL is not set');
  const ssl = /sslmode=require|render\.com/.test(connectionString) ? { rejectUnauthorized: false } : undefined;
  return new pg.Pool({ connectionString, ssl, max: 10 });
}

export async function migrate(db) {
  const sql = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
  await db.query(sql);
}

export async function tx(db, fn) {
  const client = await db.connect();
  try {
    await client.query('begin');
    const out = await fn(client);
    await client.query('commit');
    return out;
  } catch (err) {
    await client.query('rollback').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
