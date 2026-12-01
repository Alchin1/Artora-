import "server-only";
import { join } from "node:path";
import { neon } from "@neondatabase/serverless";
import { StoreUnavailableError } from "./store";

/**
 * SQL access for accounts and community artworks.
 *
 * - Production: the existing Neon Postgres (DATABASE_URL / POSTGRES_URL).
 * - Local development and tests: PGlite, an embedded Postgres, so
 *   nothing local ever touches production data.
 *
 * Migrations only ever *add* tables, columns and indexes (IF NOT EXISTS);
 * the existing contact and newsletter tables are never modified.
 */
export interface Db {
  kind: "neon" | "pglite";
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
}

const MIGRATIONS = [
  `CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT '',
    website TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_agent TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id)`,
  `CREATE TABLE IF NOT EXISTS community_artworks (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    artist_name TEXT NOT NULL,
    description TEXT NOT NULL,
    year INTEGER NOT NULL,
    medium TEXT NOT NULL,
    height_cm NUMERIC(7,1) NOT NULL,
    width_cm NUMERIC(7,1) NOT NULL,
    category TEXT NOT NULL,
    image_key TEXT NOT NULL,
    texture_key TEXT NOT NULL,
    image_width INTEGER NOT NULL,
    image_height INTEGER NOT NULL,
    image_version INTEGER NOT NULL DEFAULT 1,
    blur_data_url TEXT NOT NULL,
    dominant_color TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden')),
    review_note TEXT NOT NULL DEFAULT '',
    reviewed_at TIMESTAMPTZ,
    rights_confirmed_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS community_artworks_user_idx ON community_artworks (user_id)`,
  `CREATE INDEX IF NOT EXISTS community_artworks_status_idx ON community_artworks (status, created_at DESC)`,
  // One-time move from the earlier approval workflow to immediate publishing:
  // existing rows are kept; pending/approved become published, rejected become hidden.
  `DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'community_artworks_status_check'
               AND pg_get_constraintdef(oid) LIKE '%pending%') THEN
      ALTER TABLE community_artworks DROP CONSTRAINT community_artworks_status_check;
      UPDATE community_artworks SET status = 'published' WHERE status IN ('pending', 'approved');
      UPDATE community_artworks SET status = 'hidden' WHERE status = 'rejected';
      ALTER TABLE community_artworks ALTER COLUMN status SET DEFAULT 'published';
      ALTER TABLE community_artworks ADD CONSTRAINT community_artworks_status_check CHECK (status IN ('published', 'hidden'));
    END IF;
  END $$`,
  `CREATE TABLE IF NOT EXISTS artwork_reports (
    id BIGSERIAL PRIMARY KEY,
    artwork_id BIGINT NOT NULL REFERENCES community_artworks(id) ON DELETE CASCADE,
    reporter_key TEXT NOT NULL,
    reason TEXT NOT NULL,
    details TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (artwork_id, reporter_key)
  )`,
  // My Collection: a member's saved artworks. Each row points at exactly one
  // work — a museum work by its slug, or a community work by id (removed with
  // the work). Saving copies nothing: no image, no ownership.
  `CREATE TABLE IF NOT EXISTS favorites (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    museum_artwork_id TEXT,
    community_artwork_id BIGINT REFERENCES community_artworks(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT favorites_one_target CHECK ((museum_artwork_id IS NULL) <> (community_artwork_id IS NULL)),
    CONSTRAINT favorites_user_museum_unique UNIQUE (user_id, museum_artwork_id),
    CONSTRAINT favorites_user_community_unique UNIQUE (user_id, community_artwork_id)
  )`,
  `CREATE INDEX IF NOT EXISTS favorites_user_created_idx ON favorites (user_id, created_at DESC, id DESC)`,
  `CREATE INDEX IF NOT EXISTS favorites_community_idx ON favorites (community_artwork_id) WHERE community_artwork_id IS NOT NULL`,
];

export async function migrate(db: Db) {
  // One statement per call: the Neon HTTP driver does not run multi-statement strings.
  for (const statement of MIGRATIONS) await db.query(statement);
}

function neonDb(url: string): Db {
  const sql = neon(url);
  return {
    kind: "neon",
    query: async <T,>(text: string, params: unknown[] = []) => (await sql.query(text, params)) as T[],
  };
}

type PGliteLike = { query<T>(text: string, params?: unknown[]): Promise<{ rows: T[] }> };

/** Embedded Postgres; pass no directory for an in-memory database (tests). */
export async function createPgliteDb(dataDir?: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const pg: PGliteLike = dataDir ? new PGlite(dataDir) : new PGlite();
  const db: Db = { kind: "pglite", query: async <T,>(text: string, params: unknown[] = []) => (await pg.query<T>(text, params)).rows };
  await migrate(db);
  return db;
}

let ready: Promise<Db> | null = null;
let override: Db | null = null;

export function setDbForTesting(db: Db | null) {
  override = db;
}

export function getDb(): Promise<Db> {
  if (override) return Promise.resolve(override);
  if (ready) return ready;
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (url) {
    const db = neonDb(url);
    ready = migrate(db).then(() => db);
  } else if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
    return Promise.reject(new StoreUnavailableError("DATABASE_URL is not configured"));
  } else {
    // Next.js dev loads separate module graphs for pages and route handlers;
    // share one embedded database per process so they all see the same data.
    const g = globalThis as typeof globalThis & { __artoraPglite?: Promise<Db> };
    ready = g.__artoraPglite ??= createPgliteDb(join(process.cwd(), ".data", "pglite"));
  }
  ready = ready.catch((e) => {
    ready = null; // retry on the next request
    delete (globalThis as { __artoraPglite?: unknown }).__artoraPglite;
    throw e;
  });
  return ready;
}
