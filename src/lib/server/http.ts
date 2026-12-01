import "server-only";
import { createHash } from "node:crypto";

/** Best-effort client IP from proxy headers (Vercel sets x-forwarded-for). */
export function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

/** IPs are only stored hashed, for abuse prevention. */
export function hashIp(ip: string) {
  const salt = process.env.IP_HASH_SALT ?? "artora";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Fixed-window rate limiter kept in memory. On serverless platforms each
 * instance has its own window, so this limits bursts rather than being a
 * global quota — enough to stop a form being hammered from one client.
 */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; reset: number }>();
  return {
    check(key: string, now = Date.now()) {
      const entry = hits.get(key);
      if (!entry || entry.reset <= now) {
        hits.set(key, { count: 1, reset: now + windowMs });
        if (hits.size > 5000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
        return { ok: true, retryAfter: 0 };
      }
      entry.count++;
      return entry.count <= limit ? { ok: true, retryAfter: 0 } : { ok: false, retryAfter: Math.ceil((entry.reset - now) / 1000) };
    },
    reset: () => hits.clear(),
  };
}

/** Only accept JSON bodies of a sensible size. */
export async function readJson(request: Request, maxBytes = 16_000): Promise<unknown> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) throw new HttpError(415, "Expected a JSON request body.");
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, "That request is too large.");
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "The request body is not valid JSON.");
  }
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Rejects cross-site form posts when the browser tells us the origin. */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser clients (tests, curl)
  try {
    return new URL(origin).host === new URL(request.url).host || new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}
