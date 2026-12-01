import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { artworkFieldsSchema, MAX_SUBMISSIONS_PER_DAY, REPORT_HIDE_THRESHOLD, reportSchema, signUpSchema, type ArtworkFields } from "@/lib/accounts";
import { communityExhibition } from "@/lib/community-shared";
import { createPgliteDb, setDbForTesting, type Db } from "./db";
import { createMemoryObjectStore, setObjectStoreForTesting } from "./objects";
import { createSession, deleteSession, hashPassword, userForToken, verifyPassword, type SessionUser } from "./auth";
import { authenticate, changePassword, createUser, deleteAccount, updateProfile } from "./users";
import { canView, createWork, deleteWork, getWork, listForUser, listPublished, reportCount, reportWork, updateWork } from "./community";
import { processUpload, sniffImageType } from "./images";
import { HttpError } from "./http";

let db: Db;
const objects = createMemoryObjectStore();

const fields: ArtworkFields = {
  title: "Morning Harbour",
  artistName: "Test Painter",
  description: "Boats at rest in a quiet harbour just after sunrise.",
  year: 2024,
  medium: "Oil on linen",
  heightCm: 60,
  widthCm: 80,
  category: "Painting",
};

async function imageFile(opts: { width?: number; height?: number; format?: "jpeg" | "png" | "webp"; type?: string; exif?: boolean } = {}) {
  const { width = 800, height = 600, format = "jpeg" } = opts;
  let img = sharp({ create: { width, height, channels: 3, background: { r: 180, g: 120, b: 80 } } });
  if (opts.exif) img = img.withMetadata({ exif: { IFD0: { Copyright: "secret-gps-like-data" } } });
  const buf = await img.toFormat(format).toBuffer();
  return new File([new Uint8Array(buf)], `art.${format}`, { type: opts.type ?? `image/${format}` });
}

const expectHttp = async (p: Promise<unknown>, status: number) => {
  const err = await p.then(
    () => null,
    (e) => e,
  );
  expect(err).toBeInstanceOf(HttpError);
  expect((err as HttpError).status).toBe(status);
};

let n = 0;
async function newUser(name = "Member"): Promise<SessionUser> {
  n++;
  return createUser({ email: `user${n}@example.com`, password: "correct horse battery", displayName: `${name} ${n}` });
}

beforeAll(async () => {
  db = await createPgliteDb();
  setDbForTesting(db);
  setObjectStoreForTesting(objects);
});
afterAll(() => {
  setDbForTesting(null);
  setObjectStoreForTesting(null);
});

describe("passwords and sessions", () => {
  it("hashes passwords with a salt and verifies them", async () => {
    const a = await hashPassword("a long passphrase");
    const b = await hashPassword("a long passphrase");
    expect(a).not.toBe(b);
    expect(a).not.toContain("a long passphrase");
    expect(await verifyPassword("a long passphrase", a)).toBe(true);
    expect(await verifyPassword("a long passphrasE", a)).toBe(false);
    expect(await verifyPassword("anything", "garbage")).toBe(false);
  });

  it("stores only a hash of the session token and can revoke it", async () => {
    const user = await newUser();
    const { token } = await createSession(user.id);
    const stored = await db.query<{ id: string }>(`SELECT id FROM sessions WHERE user_id = $1`, [user.id]);
    expect(stored[0].id).not.toBe(token);
    expect((await userForToken(token))?.id).toBe(user.id);
    expect(await userForToken("forged-token")).toBeNull();
    await deleteSession(token);
    expect(await userForToken(token)).toBeNull();
  });

  it("ignores expired sessions", async () => {
    const user = await newUser();
    const { token } = await createSession(user.id);
    await db.query(`UPDATE sessions SET expires_at = now() - interval '1 minute' WHERE user_id = $1`, [user.id]);
    expect(await userForToken(token)).toBeNull();
  });

});

describe("accounts", () => {
  it("validates sign-up input", () => {
    expect(signUpSchema.safeParse({ displayName: "A", email: "x", password: "short" }).success).toBe(false);
    expect(signUpSchema.safeParse({ displayName: "Ada", email: "ada@example.com", password: "ada@example.com" }).success).toBe(false);
    expect(signUpSchema.parse({ displayName: " Ada ", email: " ADA@Example.com", password: "long enough pw" }).email).toBe("ada@example.com");
  });

  it("rejects duplicate emails and authenticates correctly", async () => {
    const user = await newUser();
    await expectHttp(createUser({ email: user.email, password: "another password", displayName: "Copy" }), 409);
    expect((await authenticate(user.email, "correct horse battery"))?.id).toBe(user.id);
    expect(await authenticate(user.email, "wrong password!!")).toBeNull();
    expect(await authenticate("nobody@example.com", "correct horse battery")).toBeNull();
  });

  it("updates profiles and changes passwords, signing out other sessions", async () => {
    const user = await newUser();
    const updated = await updateProfile(user.id, { displayName: "New Name", bio: "Painter.", location: "Lyon", website: "https://example.com" });
    expect(updated).toMatchObject({ displayName: "New Name", location: "Lyon" });

    const keep = await createSession(user.id);
    const other = await createSession(user.id);
    await expectHttp(changePassword(user.id, "wrong", "a brand new password"), 422);
    const { sessionIdForToken } = await import("./auth");
    await changePassword(user.id, "correct horse battery", "a brand new password", sessionIdForToken(keep.token));
    expect(await userForToken(keep.token)).not.toBeNull();
    expect(await userForToken(other.token)).toBeNull();
    expect(await authenticate(user.email, "a brand new password")).not.toBeNull();
  });
});

describe("image uploads", () => {
  it("recognises real image signatures", async () => {
    const jpeg = new Uint8Array(await (await imageFile()).arrayBuffer());
    expect(sniffImageType(jpeg)).toBe("image/jpeg");
    expect(sniffImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });

  it("re-encodes images, strips metadata and produces previews", async () => {
    const out = await processUpload(await imageFile({ width: 2400, height: 1600, format: "png", exif: true }));
    const meta = await sharp(out.image).metadata();
    expect(meta.format).toBe("jpeg");
    expect(Math.max(meta.width!, meta.height!)).toBe(1600);
    expect(meta.exif).toBeUndefined();
    expect(out.blurDataURL).toMatch(/^data:image\/jpeg;base64,/);
    expect(out.dominantColor).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("rejects disguised, unsupported, tiny and oversized files", async () => {
    await expectHttp(processUpload(new File([new TextEncoder().encode("not really an image")], "x.jpg", { type: "image/jpeg" })), 415);
    await expectHttp(processUpload(new File([new Uint8Array([1, 2, 3])], "x.gif", { type: "image/gif" })), 415);
    await expectHttp(processUpload(await imageFile({ width: 200, height: 200 })), 422);
    await expectHttp(processUpload(await imageFile({ width: 3000, height: 500 })), 422);
    await expectHttp(processUpload(new File([new Uint8Array(5 * 1024 * 1024)], "big.jpg", { type: "image/jpeg" })), 413);
  });
});

describe("community artworks", () => {
  it("validates artwork details", () => {
    expect(artworkFieldsSchema.safeParse({ ...fields, year: new Date().getFullYear() + 1 }).success).toBe(false);
    expect(artworkFieldsSchema.safeParse({ ...fields, category: "Sculpture of doom" }).success).toBe(false);
    expect(artworkFieldsSchema.safeParse({ ...fields, heightCm: "60.5", year: "2020" }).success).toBe(true);
  });

  it("publishes uploads immediately", async () => {
    const artist = await newUser("Artist");
    const id = await createWork(artist, fields, await imageFile());
    const work = (await getWork(id))!;
    expect(work.status).toBe("published");
    expect(objects.files.size).toBeGreaterThan(0);
    expect((await listPublished()).some((w) => w.id === id)).toBe(true);
    expect(canView(work, null)).toBe(true);
  });

  it("lets only the owner edit; edits stay published", async () => {
    const artist = await newUser("Artist");
    const other = await newUser("Other");
    const id = await createWork(artist, fields, await imageFile());

    await expectHttp(updateWork(other, id, { ...fields, title: "Hijacked" }, null), 404);
    const before = (await getWork(id))!;
    await updateWork(artist, id, { ...fields, title: "Morning Harbour II" }, await imageFile({ width: 900, height: 900 }));
    const after = (await getWork(id))!;
    expect(after.title).toBe("Morning Harbour II");
    expect(after.status).toBe("published");
    expect(after.imageVersion).toBe(before.imageVersion + 1);
    expect(after.imageWidth).toBe(after.imageHeight);
  });

  it("lets only the owner delete a work, removing its images", async () => {
    const artist = await newUser();
    const other = await newUser();
    const id = await createWork(artist, fields, await imageFile());
    const count = objects.files.size;
    await expectHttp(deleteWork(other, id), 404);
    await deleteWork(artist, id);
    expect(await getWork(id)).toBeNull();
    expect(objects.files.size).toBe(count - 2);
  });

  it("validates report reasons", () => {
    expect(reportSchema.safeParse({ reason: "Offensive or inappropriate" }).success).toBe(true);
    expect(reportSchema.safeParse({ reason: "I just don't like it" }).success).toBe(false);
  });

  it("counts each reporter once and hides a work after enough reports", async () => {
    const artist = await newUser();
    const id = await createWork(artist, fields, await imageFile());
    // The same visitor reporting twice counts once.
    await reportWork(id, "ip:abc", "Spam or misleading", "");
    await reportWork(id, "ip:abc", "Spam or misleading", "again");
    expect(await reportCount(id)).toBe(1);
    for (let i = 2; i < REPORT_HIDE_THRESHOLD; i++) expect((await reportWork(id, `user:${1000 + i}`, "Offensive or inappropriate", "")).hidden).toBe(false);
    expect((await getWork(id))!.status).toBe("published");

    const { hidden } = await reportWork(id, "user:9999", "Offensive or inappropriate", "");
    expect(hidden).toBe(true);
    const work = (await getWork(id))!;
    expect(work.status).toBe("hidden");
    expect((await listPublished()).some((w) => w.id === id)).toBe(false);
    // Hidden works are visible to their owner only.
    expect(canView(work, null)).toBe(false);
    expect(canView(work, await newUser())).toBe(false);
    expect(canView(work, artist)).toBe(true);
    // Editing does not bring a hidden work back.
    await updateWork(artist, id, { ...fields, title: "Renamed" }, null);
    expect((await getWork(id))!.status).toBe("hidden");
    // Hidden or unknown works can't be reported further.
    await expectHttp(reportWork(id, "ip:new", "Spam or misleading", ""), 404);
    await expectHttp(reportWork(999999, "ip:new", "Spam or misleading", ""), 404);
  });

  it("removes reports along with their artwork", async () => {
    const artist = await newUser();
    const id = await createWork(artist, fields, await imageFile());
    await reportWork(id, "ip:x", "Something else", "details");
    await deleteWork(artist, id);
    const rows = await db.query(`SELECT 1 FROM artwork_reports WHERE artwork_id = $1`, [id]);
    expect(rows).toHaveLength(0);
  });

  it("limits how many works can be submitted per day", async () => {
    const artist = await newUser();
    for (let i = 0; i < MAX_SUBMISSIONS_PER_DAY; i++) await createWork(artist, fields, await imageFile());
    await expectHttp(createWork(artist, fields, await imageFile()), 429);
    expect(await listForUser(artist.id)).toHaveLength(MAX_SUBMISSIONS_PER_DAY);
  });

  it("deletes an account with its artworks and images", async () => {
    const artist = await newUser();
    await createWork(artist, fields, await imageFile());
    await expectHttp(deleteAccount(artist.id, "wrong password"), 422);
    const before = objects.files.size;
    await deleteAccount(artist.id, "correct horse battery");
    expect(await listForUser(artist.id)).toHaveLength(0);
    expect(objects.files.size).toBe(before - 2);
    expect(await authenticate(artist.email, "correct horse battery")).toBeNull();
  });

  it("hangs published works in rooms of five for the 3D gallery", async () => {
    const works = Array.from({ length: 7 }, (_, i) => ({
      id: i + 1,
      userId: 1,
      title: `Work ${i + 1}`,
      artistName: "A. Artist",
      description: "x".repeat(30),
      year: 2020,
      medium: "Oil",
      heightCm: 50,
      widthCm: 40,
      category: "Painting" as const,
      imageWidth: 800,
      imageHeight: 1000,
      imageVersion: 1,
      blurDataURL: "data:",
      dominantColor: "#000000",
      status: "published" as const,
      submittedBy: "A",
      createdAt: "",
      updatedAt: "",
    }));
    const ex = communityExhibition(works);
    expect(ex.collections).toHaveLength(2);
    expect(ex.artworks.filter((a) => a.collection === ex.collections[0].id)).toHaveLength(5);
    expect(ex.artworks[0].texture).toBe("/api/community/images/1/texture?v=1");
    expect(ex.artworks[0].aspect).toBeCloseTo(0.8);
  });
});
