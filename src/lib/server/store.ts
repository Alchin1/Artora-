import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { neon } from "@neondatabase/serverless";
import type { ContactInput } from "@/lib/forms";

/**
 * Persistence for form submissions.
 *
 * - Production: Postgres (e.g. Neon via the Vercel Marketplace), selected
 *   when DATABASE_URL is set. Tables are created on first use.
 * - Development: a JSON file in .data/ so the forms work with no setup.
 * - Tests: an in-memory store (see createMemoryStore).
 */
export interface SubmissionStore {
  kind: "postgres" | "file" | "memory";
  saveContact(input: ContactInput & { ipHash: string }): Promise<{ id: string }>;
  /** Returns false if the address was already subscribed. */
  subscribe(email: string, ipHash: string): Promise<boolean>;
  ping(): Promise<void>;
}

export class StoreUnavailableError extends Error {
  constructor(message = "Storage is not configured") {
    super(message);
    this.name = "StoreUnavailableError";
  }
}

function createPostgresStore(url: string): SubmissionStore {
  const sql = neon(url);
  let ready: Promise<unknown> | null = null;
  const migrate = () =>
    (ready ??= Promise.all([
      sql`CREATE TABLE IF NOT EXISTS contact_messages (
        id BIGSERIAL PRIMARY KEY,
        topic TEXT NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        message TEXT NOT NULL,
        artwork_id TEXT,
        ip_hash TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`,
      sql`CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id BIGSERIAL PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        ip_hash TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`,
    ]).catch((e) => {
      ready = null; // retry on the next request
      throw e;
    }));

  return {
    kind: "postgres",
    async saveContact(m) {
      await migrate();
      const rows = await sql`
        INSERT INTO contact_messages (topic, name, email, message, artwork_id, ip_hash)
        VALUES (${m.topic}, ${m.name}, ${m.email}, ${m.message}, ${m.artworkId || null}, ${m.ipHash})
        RETURNING id`;
      return { id: String(rows[0].id) };
    },
    async subscribe(email, ipHash) {
      await migrate();
      const rows = await sql`
        INSERT INTO newsletter_subscribers (email, ip_hash) VALUES (${email}, ${ipHash})
        ON CONFLICT (email) DO NOTHING
        RETURNING id`;
      return rows.length > 0;
    },
    async ping() {
      await migrate();
      await sql`SELECT 1`;
    },
  };
}

interface FileData {
  contact: (ContactInput & { id: string; ipHash: string; createdAt: string })[];
  newsletter: { email: string; ipHash: string; createdAt: string }[];
}

function createFileStore(dir = join(process.cwd(), ".data")): SubmissionStore {
  const file = join(dir, "submissions.json");
  let queue = Promise.resolve();
  const read = async (): Promise<FileData> => {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch {
      return { contact: [], newsletter: [] };
    }
  };
  // Serialise writes so concurrent requests don't clobber each other.
  const update = <T,>(fn: (d: FileData) => T) => {
    const run = queue.then(async () => {
      const data = await read();
      const result = fn(data);
      await mkdir(dir, { recursive: true });
      await writeFile(file, JSON.stringify(data, null, 2));
      return result;
    });
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  };
  return {
    kind: "file",
    saveContact: (m) =>
      update((d) => {
        const id = String(d.contact.length + 1);
        d.contact.push({ ...m, id, createdAt: new Date().toISOString() });
        return { id };
      }),
    subscribe: (email, ipHash) =>
      update((d) => {
        if (d.newsletter.some((n) => n.email === email)) return false;
        d.newsletter.push({ email, ipHash, createdAt: new Date().toISOString() });
        return true;
      }),
    ping: async () => undefined,
  };
}

export function createMemoryStore(): SubmissionStore & { contact: unknown[]; newsletter: Set<string> } {
  const contact: unknown[] = [];
  const newsletter = new Set<string>();
  return {
    kind: "memory",
    contact,
    newsletter,
    async saveContact(m) {
      contact.push(m);
      return { id: String(contact.length) };
    },
    async subscribe(email) {
      if (newsletter.has(email)) return false;
      newsletter.add(email);
      return true;
    },
    ping: async () => undefined,
  };
}

let cached: SubmissionStore | null = null;
let override: SubmissionStore | null = null;

/** Lets tests inject an in-memory store. */
export function setStoreForTesting(store: SubmissionStore | null) {
  override = store;
}

export function getStore(): SubmissionStore {
  if (override) return override;
  if (cached) return cached;
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (url) return (cached = createPostgresStore(url));
  // Serverless filesystems are read-only; never pretend to save in production.
  if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
    throw new StoreUnavailableError();
  }
  return (cached = createFileStore());
}
