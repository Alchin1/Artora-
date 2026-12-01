import { describe, expect, it } from "vitest";
import { migrate, type Db } from "./db";

/** A database laid out the way production was before instant publishing. */
async function legacyDb(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const pg = new PGlite();
  const db: Db = { kind: "pglite", query: async <T,>(text: string, params: unknown[] = []) => (await pg.query<T>(text, params)).rows };
  await db.query(`CREATE TABLE users (id BIGSERIAL PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, display_name TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT '', website TEXT NOT NULL DEFAULT '', location TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await db.query(`CREATE TABLE community_artworks (
    id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL, artist_name TEXT NOT NULL, description TEXT NOT NULL, year INTEGER NOT NULL, medium TEXT NOT NULL,
    height_cm NUMERIC(7,1) NOT NULL, width_cm NUMERIC(7,1) NOT NULL, category TEXT NOT NULL,
    image_key TEXT NOT NULL, texture_key TEXT NOT NULL, image_width INTEGER NOT NULL, image_height INTEGER NOT NULL,
    image_version INTEGER NOT NULL DEFAULT 1, blur_data_url TEXT NOT NULL, dominant_color TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    review_note TEXT NOT NULL DEFAULT '', reviewed_at TIMESTAMPTZ, rights_confirmed_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await db.query(`INSERT INTO users (email, password_hash, display_name) VALUES ('a@example.com', 'x', 'A')`);
  for (const status of ["pending", "approved", "rejected"]) {
    await db.query(
      `INSERT INTO community_artworks (user_id, title, artist_name, description, year, medium, height_cm, width_cm, category,
        image_key, texture_key, image_width, image_height, blur_data_url, dominant_color, status, rights_confirmed_at)
       VALUES (1, $1, 'A', 'd', 2020, 'Oil', 10, 10, 'Painting', 'k', 't', 800, 800, 'b', '#000000', $1, now())`,
      [status],
    );
  }
  return db;
}

describe("database migrations", () => {
  it("moves existing works to the new statuses without losing any, and is safe to re-run", async () => {
    const db = await legacyDb();
    await migrate(db);
    await migrate(db); // idempotent

    const rows = await db.query<{ title: string; status: string }>(`SELECT title, status FROM community_artworks ORDER BY id`);
    expect(rows).toEqual([
      { title: "pending", status: "published" },
      { title: "approved", status: "published" },
      { title: "rejected", status: "hidden" },
    ]);
    // Old statuses are no longer accepted; new rows default to published.
    await expect(db.query(`UPDATE community_artworks SET status = 'pending' WHERE id = 1`)).rejects.toThrow();
    const [fresh] = await db.query<{ status: string }>(
      `INSERT INTO community_artworks (user_id, title, artist_name, description, year, medium, height_cm, width_cm, category,
        image_key, texture_key, image_width, image_height, blur_data_url, dominant_color, rights_confirmed_at)
       VALUES (1, 'new', 'A', 'd', 2020, 'Oil', 10, 10, 'Painting', 'k', 't', 800, 800, 'b', '#000000', now()) RETURNING status`,
    );
    expect(fresh.status).toBe("published");
    // The users table and its data are untouched.
    expect(await db.query(`SELECT email FROM users`)).toEqual([{ email: "a@example.com" }]);
  });
});
