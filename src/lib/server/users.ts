import "server-only";
import { getDb } from "./db";
import { HttpError } from "./http";
import { getDummyHash, hashPassword, toSessionUser, verifyPassword, type SessionUser } from "./auth";
import { deleteUserImages } from "./community";

type UserRow = Parameters<typeof toSessionUser>[0] & { password_hash: string };

export async function createUser(input: { email: string; password: string; displayName: string }): Promise<SessionUser> {
  const db = await getDb();
  const hash = await hashPassword(input.password);
  const rows = await db.query<UserRow>(
    `INSERT INTO users (email, password_hash, display_name) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, email, display_name, bio, website, location, created_at, password_hash`,
    [input.email, hash, input.displayName],
  );
  if (!rows[0]) throw new HttpError(409, "An account with this email already exists. Try signing in instead.");
  return toSessionUser(rows[0]);
}

/** Returns the user for valid credentials, or null — always taking about the same time. */
export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
  const db = await getDb();
  const rows = await db.query<UserRow>(
    `SELECT id, email, display_name, bio, website, location, created_at, password_hash FROM users WHERE email = $1`,
    [email],
  );
  const row = rows[0];
  const ok = await verifyPassword(password, row?.password_hash ?? (await getDummyHash()));
  return row && ok ? toSessionUser(row) : null;
}

export async function updateProfile(userId: number, p: { displayName: string; bio: string; location: string; website: string }) {
  const db = await getDb();
  const rows = await db.query<UserRow>(
    `UPDATE users SET display_name = $2, bio = $3, location = $4, website = $5, updated_at = now()
      WHERE id = $1 RETURNING id, email, display_name, bio, website, location, created_at, password_hash`,
    [userId, p.displayName, p.bio, p.location, p.website],
  );
  return toSessionUser(rows[0]);
}

async function checkPassword(userId: number, password: string) {
  const db = await getDb();
  const rows = await db.query<{ password_hash: string }>(`SELECT password_hash FROM users WHERE id = $1`, [userId]);
  if (!rows[0] || !(await verifyPassword(password, rows[0].password_hash))) {
    throw new HttpError(422, "That password isn't correct.");
  }
}

/** Changes the password and signs out every other session. */
export async function changePassword(userId: number, current: string, next: string, keepSessionHash?: string) {
  await checkPassword(userId, current);
  const db = await getDb();
  await db.query(`UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1`, [userId, await hashPassword(next)]);
  await db.query(`DELETE FROM sessions WHERE user_id = $1 AND id <> $2`, [userId, keepSessionHash ?? ""]);
}

/** Permanently deletes the account, its sessions, artworks and stored images. */
export async function deleteAccount(userId: number, password: string) {
  await checkPassword(userId, password);
  const removed = await deleteUserImages(userId);
  const db = await getDb();
  await db.query(`DELETE FROM users WHERE id = $1`, [userId]);
  return { removedArtworks: removed };
}
