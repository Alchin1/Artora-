import "server-only";
import { del, get, put } from "@vercel/blob";
import { getDb, type Db } from "./db";
import { StoreUnavailableError } from "./store";

/**
 * Object storage for uploaded artwork images.
 *
 * - Production: a *private* Vercel Blob store. Files are never exposed by
 *   URL; they are streamed through /api/community/images, which checks
 *   whether the viewer may see them.
 * - Local development: the embedded development database.
 * - Tests: in memory.
 */
export interface ObjectStore {
  kind: "blob" | "local" | "memory";
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<{ body: ReadableStream<Uint8Array> | Buffer; contentType: string } | null>;
  delete(keys: string[]): Promise<void>;
}

function blobStore(): ObjectStore {
  return {
    kind: "blob",
    async put(key, body, contentType) {
      await put(key, body, { access: "private", contentType, addRandomSuffix: false, allowOverwrite: true });
    },
    async get(key) {
      const res = await get(key, { access: "private" });
      if (!res || res.statusCode !== 200) return null;
      return { body: res.stream, contentType: res.blob.contentType ?? "application/octet-stream" };
    },
    async delete(keys) {
      if (keys.length) await del(keys);
    },
  };
}

/** Development store: images live in the local embedded database, so nothing touches the filesystem. */
function localStore(): ObjectStore {
  let ready: Promise<Db> | null = null;
  const db = () =>
    (ready ??= getDb().then(async (d) => {
      // Never put development files in a shared or production database.
      if (d.kind !== "pglite") throw new StoreUnavailableError("BLOB_READ_WRITE_TOKEN is required with a remote database");
      await d.query(`CREATE TABLE IF NOT EXISTS dev_objects (key TEXT PRIMARY KEY, body BYTEA NOT NULL, content_type TEXT NOT NULL)`);
      return d;
    }));
  return {
    kind: "local",
    async put(key, body, contentType) {
      await (await db()).query(
        `INSERT INTO dev_objects (key, body, content_type) VALUES ($1, $2, $3)
         ON CONFLICT (key) DO UPDATE SET body = EXCLUDED.body, content_type = EXCLUDED.content_type`,
        [key, body, contentType],
      );
    },
    async get(key) {
      const rows = await (await db()).query<{ body: Uint8Array; content_type: string }>(`SELECT body, content_type FROM dev_objects WHERE key = $1`, [key]);
      return rows[0] ? { body: Buffer.from(rows[0].body), contentType: rows[0].content_type } : null;
    },
    async delete(keys) {
      if (keys.length) await (await db()).query(`DELETE FROM dev_objects WHERE key = ANY($1)`, [keys]);
    },
  };
}

export function createMemoryObjectStore(): ObjectStore & { files: Map<string, Buffer> } {
  const files = new Map<string, Buffer>();
  return {
    kind: "memory",
    files,
    async put(key, body) {
      files.set(key, body);
    },
    async get(key) {
      const body = files.get(key);
      return body ? { body, contentType: "image/jpeg" } : null;
    },
    async delete(keys) {
      keys.forEach((k) => files.delete(k));
    },
  };
}

let cached: ObjectStore | null = null;
let override: ObjectStore | null = null;

export function setObjectStoreForTesting(store: ObjectStore | null) {
  override = store;
}

export function getObjectStore(): ObjectStore {
  if (override) return override;
  if (cached) return cached;
  if (process.env.BLOB_READ_WRITE_TOKEN) return (cached = blobStore());
  if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
    throw new StoreUnavailableError("BLOB_READ_WRITE_TOKEN is not configured");
  }
  return (cached = localStore());
}
