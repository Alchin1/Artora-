import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { fieldErrors } from "@/lib/forms";
import { clientIp, createRateLimiter, hashIp, HttpError, readJson, sameOrigin } from "./http";
import { StoreUnavailableError } from "./store";

type Json = Record<string, unknown>;

export const respond = (body: Json, status = 200, headers: HeadersInit = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/**
 * Wraps an API handler with the checks every account endpoint shares:
 * same-origin enforcement for state-changing requests, optional rate
 * limiting, and error mapping that never leaks internals.
 */
export function route<C = unknown>(
  run: (request: Request, ctx: C) => Promise<Response>,
  opts: { limiter?: ReturnType<typeof createRateLimiter> } = {},
) {
  return async (request: Request, ctx: C) => {
    try {
      if (request.method !== "GET" && !sameOrigin(request)) {
        return respond({ ok: false, message: "Cross-site requests are not allowed." }, 403);
      }
      if (opts.limiter) {
        const limit = opts.limiter.check(hashIp(clientIp(request)));
        if (!limit.ok) {
          return respond({ ok: false, message: "Too many attempts — please wait a few minutes and try again." }, 429, {
            "Retry-After": String(limit.retryAfter),
          });
        }
      }
      return await run(request, ctx);
    } catch (error) {
      // Let Next.js handle its own control-flow signals (prerendering, redirects).
      unstable_rethrow(error);
      if (error instanceof ValidationError) return respond({ ok: false, message: error.message, errors: error.errors }, 422);
      if (error instanceof HttpError) return respond({ ok: false, message: error.message }, error.status);
      if (error instanceof StoreUnavailableError) {
        console.error("Storage is not configured:", error.message);
        return respond({ ok: false, message: "This service is temporarily unavailable. Please try again later." }, 503);
      }
      console.error("API request failed", error);
      return respond({ ok: false, message: "Something went wrong on our side. Please try again in a moment." }, 500);
    }
  };
}

/** Parses and validates a JSON body; throws a 422 with per-field errors. */
export async function parseJson<S extends z.ZodType>(request: Request, schema: S): Promise<z.infer<S>> {
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) throw new ValidationError(fieldErrors(parsed.error));
  return parsed.data;
}

export class ValidationError extends HttpError {
  constructor(public errors: Record<string, string | undefined>) {
    super(422, "Please check the highlighted fields.");
  }
}

export const authLimiter = createRateLimiter(10, 15 * 60_000);
export const signUpLimiter = createRateLimiter(5, 60 * 60_000);
export const uploadLimiter = createRateLimiter(20, 60 * 60_000);
export const reportLimiter = createRateLimiter(10, 60 * 60_000);
export const favoriteLimiter = createRateLimiter(120, 5 * 60_000);
