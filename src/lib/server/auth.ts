import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getDb } from "./db";
import { HttpError } from "./http";

/**
 * Email + password authentication with database-backed sessions.
 *
 * - Passwords: scrypt (N=2^15, r=8, p=1) with a per-user random salt.
 * - Sessions: a random 256-bit token in an HttpOnly, Secure, SameSite=Lax
 *   cookie; only its SHA-256 hash is stored, so a database leak cannot be
 *   replayed as a login.
 * - Mutating API routes also check the request Origin (see http.ts).
 */

export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-artora_session" : "artora_session";
const SESSION_DAYS = 30;
const SCRYPT = { N: 2 ** 15, r: 8, p: 1, keylen: 64 } as const;

function scryptAsync(password: string, salt: Buffer, opts: { N: number; r: number; p: number; keylen: number }) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, opts.keylen, { N: opts.N, r: opts.r, p: opts.p, maxmem: 128 * opts.N * opts.r * 2 }, (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  );
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [alg, n, r, p, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const key = await scryptAsync(password, Buffer.from(salt, "base64"), { N: Number(n), r: Number(r), p: Number(p), keylen: expected.length });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

/** A hash computed for unknown emails so login timing doesn't reveal which accounts exist. */
let dummyHash: Promise<string> | null = null;
export const getDummyHash = () => (dummyHash ??= hashPassword("not-a-real-password-artora"));

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** The database id of a session is the hash of its token. */
export const sessionIdForToken = sha256;

export interface SessionUser {
  id: number;
  email: string;
  displayName: string;
  bio: string;
  website: string;
  location: string;
  createdAt: string;
  isAdmin: boolean;
}

/** Administrators are configured by email in ADMIN_EMAILS (comma-separated). */
export function isAdminEmail(email: string) {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

type UserRow = { id: string | number; email: string; display_name: string; bio: string; website: string; location: string; created_at: string | Date };

export function toSessionUser(row: UserRow): SessionUser {
  return {
    id: Number(row.id),
    email: row.email,
    displayName: row.display_name,
    bio: row.bio,
    website: row.website,
    location: row.location,
    createdAt: new Date(row.created_at).toISOString(),
    isAdmin: isAdminEmail(row.email),
  };
}

/** Creates a session row and returns the raw token for the cookie. */
export async function createSession(userId: number, userAgent = "") {
  const db = await getDb();
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.query(`INSERT INTO sessions (id, user_id, user_agent, expires_at) VALUES ($1, $2, $3, $4)`, [
    sha256(token),
    userId,
    userAgent.slice(0, 200),
    expires.toISOString(),
  ]);
  // Opportunistic clean-up of expired sessions.
  await db.query(`DELETE FROM sessions WHERE expires_at < now()`);
  return { token, expires };
}

export async function userForToken(token: string | undefined): Promise<SessionUser | null> {
  if (!token || token.length > 100) return null;
  const db = await getDb();
  const rows = await db.query<UserRow>(
    `SELECT u.id, u.email, u.display_name, u.bio, u.website, u.location, u.created_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = $1 AND s.expires_at > now()`,
    [sha256(token)],
  );
  return rows[0] ? toSessionUser(rows[0]) : null;
}

export async function deleteSession(token: string | undefined) {
  if (!token) return;
  const db = await getDb();
  await db.query(`DELETE FROM sessions WHERE id = $1`, [sha256(token)]);
}

export async function setSessionCookie(token: string, expires: Date) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in user for this request (memoised per request). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  // Mark the render as request-time before touching the database.
  await connection();
  return userForToken(await getSessionToken());
});

export async function getSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "Please sign in to continue.");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!user.isAdmin) throw new HttpError(403, "Only administrators can do that.");
  return user;
}
