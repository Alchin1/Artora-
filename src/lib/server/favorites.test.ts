import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ArtworkFields } from "@/lib/accounts";
import { artworks } from "@/lib/data";
import { communityRef, MAX_FAVORITES } from "@/lib/favorites-shared";
import type { SessionUser } from "./auth";
import { createWork, deleteWork } from "./community";
import { createPgliteDb, setDbForTesting, type Db } from "./db";
import { addFavorite, listFavoriteRefs, listSaved, removeFavorite } from "./favorites";
import { HttpError } from "./http";
import { createMemoryObjectStore, setObjectStoreForTesting } from "./objects";
import { createUser, deleteAccount } from "./users";

let db: Db;
const objects = createMemoryObjectStore();

const fields: ArtworkFields = {
  title: "Evening Field",
  artistName: "Test Painter",
  description: "A wheat field as the light goes, painted from memory.",
  year: 2025,
  medium: "Oil on board",
  heightCm: 40,
  widthCm: 50,
  category: "Painting",
};

async function imageFile() {
  const buf = await sharp({ create: { width: 500, height: 400, channels: 3, background: { r: 90, g: 120, b: 160 } } })
    .jpeg()
    .toBuffer();
  return new File([new Uint8Array(buf)], "art.jpg", { type: "image/jpeg" });
}

let n = 0;
const newUser = (): Promise<SessionUser> => {
  n++;
  return createUser({ email: `collector${n}@example.com`, password: "correct horse battery", displayName: `Collector ${n}` });
};

const expectHttp = async (p: Promise<unknown>, status: number) => {
  const err = await p.then(
    () => null,
    (e) => e,
  );
  expect(err).toBeInstanceOf(HttpError);
  expect((err as HttpError).status).toBe(status);
};

const museumA = artworks[0].id;
const museumB = artworks[1].id;

beforeAll(async () => {
  db = await createPgliteDb();
  setDbForTesting(db);
  setObjectStoreForTesting(objects);
});
afterAll(() => {
  setDbForTesting(null);
  setObjectStoreForTesting(null);
});

describe("saving and removing artworks", () => {
  it("saves and removes museum and community works", async () => {
    const artist = await newUser();
    const collector = await newUser();
    const workId = await createWork(artist, fields, await imageFile());

    await addFavorite(collector, museumA);
    await addFavorite(collector, communityRef(workId));
    expect(new Set(await listFavoriteRefs(collector.id))).toEqual(new Set([museumA, communityRef(workId)]));

    const saved = await listSaved(collector.id);
    // Most recently saved first.
    expect(saved.map((s) => s.saved.ref)).toEqual([communityRef(workId), museumA]);
    const community = saved.find((s) => s.saved.source === "community")!;
    expect(community.saved).toMatchObject({ title: fields.title, artistName: fields.artistName, href: `/community/${workId}` });
    expect(community.artwork.id).toBe(communityRef(workId));

    await removeFavorite(collector, museumA);
    expect(await listFavoriteRefs(collector.id)).toEqual([communityRef(workId)]);
    // Removing again is harmless.
    await removeFavorite(collector, museumA);
    await removeFavorite(collector, communityRef(workId));
    expect(await listFavoriteRefs(collector.id)).toEqual([]);
  });

  it("prevents duplicates, including at the database level", async () => {
    const user = await newUser();
    await addFavorite(user, museumA);
    await addFavorite(user, museumA);
    await Promise.all([addFavorite(user, museumB), addFavorite(user, museumB)]);
    expect(await listFavoriteRefs(user.id)).toHaveLength(2);
    await expect(db.query(`INSERT INTO favorites (user_id, museum_artwork_id) VALUES ($1, $2)`, [user.id, museumA])).rejects.toThrow();
    // A row must point at exactly one work.
    await expect(db.query(`INSERT INTO favorites (user_id) VALUES ($1)`, [user.id])).rejects.toThrow();
    await expect(
      db.query(`INSERT INTO favorites (user_id, museum_artwork_id, community_artwork_id) VALUES ($1, 'x', 1)`, [user.id]),
    ).rejects.toThrow();
  });

  it("rejects malformed, unknown and hidden works", async () => {
    const user = await newUser();
    for (const ref of ["", "not a slug", "../etc", "community-0", "community-abc", "community-1x", 42, null, "no-such-artwork"]) {
      await expectHttp(addFavorite(user, ref), 404);
    }
    await expectHttp(addFavorite(user, communityRef(999_999)), 404);

    const artist = await newUser();
    const id = await createWork(artist, fields, await imageFile());
    await db.query(`UPDATE community_artworks SET status = 'hidden' WHERE id = $1`, [id]);
    await expectHttp(addFavorite(user, communityRef(id)), 404);
    expect(await listFavoriteRefs(user.id)).toEqual([]);
  });

  it("caps the size of a collection", async () => {
    const user = await newUser();
    await db.query(
      `INSERT INTO favorites (user_id, museum_artwork_id) SELECT $1, 'filler-' || g FROM generate_series(1, $2) g`,
      [user.id, MAX_FAVORITES],
    );
    await expectHttp(addFavorite(user, museumA), 429);
  });

  it("does not copy images or change ownership when saving", async () => {
    const artist = await newUser();
    const collector = await newUser();
    const id = await createWork(artist, fields, await imageFile());
    const before = objects.files.size;
    const [row] = await db.query<{ user_id: string; image_key: string }>(`SELECT user_id, image_key FROM community_artworks WHERE id = $1`, [id]);
    await addFavorite(collector, communityRef(id));
    expect(objects.files.size).toBe(before);
    const [after] = await db.query<{ user_id: string; image_key: string }>(`SELECT user_id, image_key FROM community_artworks WHERE id = $1`, [id]);
    expect(after).toEqual(row);
    expect(Number(after.user_id)).toBe(artist.id);
  });
});

describe("collection privacy", () => {
  it("keeps each member's collection separate", async () => {
    const alice = await newUser();
    const bob = await newUser();
    await addFavorite(alice, museumA);
    await addFavorite(bob, museumB);
    expect(await listFavoriteRefs(alice.id)).toEqual([museumA]);
    expect(await listFavoriteRefs(bob.id)).toEqual([museumB]);
    expect((await listSaved(alice.id)).map((s) => s.saved.ref)).toEqual([museumA]);

    // Bob removing "museumA" only ever touches Bob's own rows.
    await removeFavorite(bob, museumA);
    expect(await listFavoriteRefs(alice.id)).toEqual([museumA]);
  });

  it("drops works that are hidden or deleted, and collections with deleted accounts", async () => {
    const artist = await newUser();
    const collector = await newUser();
    const hidden = await createWork(artist, fields, await imageFile());
    const deleted = await createWork(artist, { ...fields, title: "Gone" }, await imageFile());
    await addFavorite(collector, communityRef(hidden));
    await addFavorite(collector, communityRef(deleted));
    await addFavorite(collector, museumA);

    await db.query(`UPDATE community_artworks SET status = 'hidden' WHERE id = $1`, [hidden]);
    await deleteWork(artist, deleted);
    expect((await listSaved(collector.id)).map((s) => s.saved.ref)).toEqual([museumA]);
    // The deleted work's favourite is removed with it.
    expect(await listFavoriteRefs(collector.id)).not.toContain(communityRef(deleted));

    await deleteAccount(collector.id, "correct horse battery");
    const [{ c }] = await db.query<{ c: string | number }>(`SELECT count(*) AS c FROM favorites WHERE user_id = $1`, [collector.id]);
    expect(Number(c)).toBe(0);
  });
});
