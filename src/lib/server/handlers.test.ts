import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contactLimiter, handleContact, handleHealth, handleNewsletter, newsletterLimiter } from "./handlers";
import { createMemoryStore, setStoreForTesting, StoreUnavailableError } from "./store";
import { contactSchema, newsletterSchema } from "@/lib/forms";

const url = "https://artora.test/api/x";
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.7", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const validContact = {
  topic: "About an artwork",
  name: "Ada Visitor",
  email: "Ada@Example.com",
  message: "Could you tell me more about this painting?",
  artworkId: "the-bedroom",
};

let store: ReturnType<typeof createMemoryStore>;

beforeEach(() => {
  store = createMemoryStore();
  setStoreForTesting(store);
  contactLimiter.reset();
  newsletterLimiter.reset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  setStoreForTesting(null);
  vi.restoreAllMocks();
});

describe("form schemas", () => {
  it("normalises email addresses", () => {
    expect(newsletterSchema.parse({ email: "  Someone@Example.COM " }).email).toBe("someone@example.com");
  });
  it("rejects short messages and unknown topics", () => {
    expect(contactSchema.safeParse({ ...validContact, message: "hi" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...validContact, topic: "Spam" }).success).toBe(false);
  });
});

describe("POST /api/contact", () => {
  it("stores a valid message", async () => {
    const res = await handleContact(post(validContact));
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ ok: true });
    expect(store.contact).toHaveLength(1);
    expect(store.contact[0]).toMatchObject({ email: "ada@example.com", artworkId: "the-bedroom" });
    // Only a hash of the IP is kept.
    expect(JSON.stringify(store.contact[0])).not.toContain("203.0.113.7");
  });

  it("returns field errors for invalid input", async () => {
    const res = await handleContact(post({ topic: "General inquiry", name: "", email: "nope", message: "short" }));
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(Object.keys(body.errors)).toEqual(expect.arrayContaining(["name", "email", "message"]));
    expect(store.contact).toHaveLength(0);
  });

  it("explains missing fields in plain language", async () => {
    const body = await (await handleContact(post({}))).json();
    expect(body.errors).toMatchObject({
      topic: "Please choose a topic.",
      name: "Please tell us your name.",
      email: "Please enter your email address.",
      message: "Please write a message.",
    });
  });

  it("drops unknown artwork references", async () => {
    await handleContact(post({ ...validContact, artworkId: "not-a-real-work" }));
    expect(store.contact[0]).toMatchObject({ artworkId: "" });
  });

  it("silently discards honeypot submissions", async () => {
    const res = await handleContact(post({ ...validContact, website: "http://spam.example" }));
    expect(res.status).toBe(200);
    expect(store.contact).toHaveLength(0);
  });

  it("rejects malformed JSON, wrong content types and cross-site posts", async () => {
    expect((await handleContact(post("{oops"))).status).toBe(400);
    expect((await handleContact(new Request(url, { method: "POST", body: "a=b" }))).status).toBe(415);
    expect((await handleContact(post(validContact, { origin: "https://evil.example" }))).status).toBe(403);
    expect((await handleContact(post(validContact, { origin: "https://artora.test" }))).status).toBe(201);
  });

  it("rate-limits repeated submissions from one client", async () => {
    for (let i = 0; i < 5; i++) expect((await handleContact(post(validContact))).status).toBe(201);
    const blocked = await handleContact(post(validContact));
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    // A different client is unaffected.
    expect((await handleContact(post(validContact, { "x-forwarded-for": "198.51.100.1" }))).status).toBe(201);
  });

  it("reports a clear 503 when storage is not configured", async () => {
    setStoreForTesting({
      ...store,
      saveContact: () => Promise.reject(new StoreUnavailableError()),
    });
    const res = await handleContact(post(validContact));
    expect(res.status).toBe(503);
    expect((await res.json()).ok).toBe(false);
  });

  it("hides internal errors behind a generic 500", async () => {
    setStoreForTesting({ ...store, saveContact: () => Promise.reject(new Error("connection refused at 10.0.0.1")) });
    const res = await handleContact(post(validContact));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("10.0.0.1");
  });
});

describe("POST /api/newsletter", () => {
  it("subscribes once and recognises repeat sign-ups", async () => {
    const first = await handleNewsletter(post({ email: "reader@example.com" }));
    expect(first.status).toBe(201);
    const again = await handleNewsletter(post({ email: "READER@example.com" }));
    expect(again.status).toBe(200);
    expect((await again.json()).message).toMatch(/already/i);
    expect(store.newsletter.size).toBe(1);
  });

  it("rejects invalid addresses", async () => {
    expect((await handleNewsletter(post({ email: "not-an-email" }))).status).toBe(422);
  });
});

describe("GET /api/health", () => {
  it("reports the storage backend", async () => {
    const res = await handleHealth();
    expect(await res.json()).toEqual({ ok: true, storage: "memory" });
  });
});
