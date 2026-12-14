import { createPool, migrate } from '../src/db.js';

const db = createPool();
await migrate(db);
await db.end();
console.log('Schema is up to date.');
