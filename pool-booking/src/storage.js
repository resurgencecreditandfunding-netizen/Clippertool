// Photo storage. Uses Cloudflare R2 when R2_* variables are set, local disk otherwise.
import fs from 'node:fs/promises';
import path from 'node:path';
import { AwsClient } from 'aws4fetch';

export function createStorage(env = process.env) {
  if (env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET) {
    const client = new AwsClient({
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      service: 's3',
      region: 'auto',
    });
    const base = `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${env.R2_BUCKET}/`;
    return {
      kind: 'r2',
      async put(key, buf, type) {
        const res = await client.fetch(base + key, { method: 'PUT', body: buf, headers: { 'content-type': type } });
        if (!res.ok) throw new Error(`R2 upload failed: ${res.status}`);
      },
      async get(key) {
        const res = await client.fetch(base + key);
        if (res.status === 404) return null;
        if (!res.ok) throw new Error(`R2 read failed: ${res.status}`);
        return Buffer.from(await res.arrayBuffer());
      },
    };
  }
  const root = path.resolve(env.UPLOAD_DIR || 'data/uploads');
  return {
    kind: 'disk',
    async put(key, buf) {
      const file = path.join(root, key);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, buf);
    },
    async get(key) {
      try {
        return await fs.readFile(path.join(root, key));
      } catch {
        return null;
      }
    },
  };
}

export const PHOTO_KEY = /^uploads\/\d{4}-\d{2}\/[a-f0-9-]{36}\.jpg$/;
