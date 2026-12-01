import "server-only";
import { contactSchema, fieldErrors, newsletterSchema, type ApiResult } from "@/lib/forms";
import { getArtwork } from "@/lib/data";
import { clientIp, createRateLimiter, hashIp, HttpError, readJson, sameOrigin } from "./http";
import { getStore, StoreUnavailableError } from "./store";
import { notifyContact } from "./notify";

export const contactLimiter = createRateLimiter(5, 10 * 60_000);
export const newsletterLimiter = createRateLimiter(10, 10 * 60_000);

const json = (body: ApiResult, status = 200, headers: HeadersInit = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/** Shared request pipeline: origin check, rate limit, JSON parsing and error mapping. */
async function handle(
  request: Request,
  limiter: ReturnType<typeof createRateLimiter>,
  run: (body: unknown, ipHash: string) => Promise<Response>,
) {
  try {
    if (!sameOrigin(request)) return json({ ok: false, message: "Cross-site submissions are not allowed." }, 403);
    const ipHash = hashIp(clientIp(request));
    const limit = limiter.check(ipHash);
    if (!limit.ok) {
      return json({ ok: false, message: "Too many attempts — please wait a few minutes and try again." }, 429, {
        "Retry-After": String(limit.retryAfter),
      });
    }
    return await run(await readJson(request), ipHash);
  } catch (error) {
    if (error instanceof HttpError) return json({ ok: false, message: error.message }, error.status);
    if (error instanceof StoreUnavailableError) {
      console.error("Form storage is not configured: set DATABASE_URL.");
      return json({ ok: false, message: "Our message service is temporarily unavailable. Please email hello@artora.example." }, 503);
    }
    console.error("Form submission failed", error);
    return json({ ok: false, message: "Something went wrong on our side. Please try again in a moment." }, 500);
  }
}

export function handleContact(request: Request) {
  return handle(request, contactLimiter, async (body, ipHash) => {
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return json({ ok: false, message: "Please check the highlighted fields.", errors: fieldErrors(parsed.error) }, 422);
    }
    const data = parsed.data;
    // Bots fill the hidden field; pretend success so they learn nothing.
    if (data.website) return json({ ok: true, message: "Thank you — your message has been received." });
    if (data.artworkId && !getArtwork(data.artworkId)) data.artworkId = "";

    const { id } = await getStore().saveContact({ ...data, ipHash });
    await notifyContact(data, id);
    return json({ ok: true, message: "Thank you — your message has been received." }, 201);
  });
}

export function handleNewsletter(request: Request) {
  return handle(request, newsletterLimiter, async (body, ipHash) => {
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return json({ ok: false, message: "Please enter a valid email address.", errors: fieldErrors(parsed.error) }, 422);
    }
    if (parsed.data.website) return json({ ok: true, message: "You're on the list." });
    const added = await getStore().subscribe(parsed.data.email, ipHash);
    return json(
      { ok: true, message: added ? "You're on the list — see you at the next opening." : "You're already subscribed — thank you!" },
      added ? 201 : 200,
    );
  });
}

export async function handleHealth() {
  try {
    const store = getStore();
    await store.ping();
    return Response.json({ ok: true, storage: store.kind }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const unconfigured = error instanceof StoreUnavailableError;
    if (!unconfigured) console.error("Health check failed", error);
    return Response.json(
      { ok: false, storage: unconfigured ? "unconfigured" : "error" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
