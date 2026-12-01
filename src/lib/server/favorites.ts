import "server-only";
import { getArtist, getArtwork } from "@/lib/data";
import { communityHref, communityImageUrl, toGalleryArtwork } from "@/lib/community-shared";
import { communityRef, MAX_FAVORITES, parseFavoriteRef, type SavedArtwork } from "@/lib/favorites-shared";
import type { Artwork } from "@/lib/types";
import type { SessionUser } from "./auth";
import { getWork, listPublishedByIds } from "./community";
import { getDb } from "./db";
import { HttpError } from "./http";

/**
 * My Collection: each member's private list of saved artworks.
 *
 * Every query is scoped to the signed-in member's id, so nobody can read or
 * change another member's collection. A favourite is only a pointer — the
 * artwork's image and ownership are untouched.
 */

type FavoriteRow = {
  museum_artwork_id: string | null;
  community_artwork_id: string | number | null;
  created_at: string | Date;
};

const NOT_FOUND = "Artwork not found.";

function target(ref: unknown) {
  const t = parseFavoriteRef(ref);
  if (!t) throw new HttpError(404, NOT_FOUND);
  return t;
}

const refOf = (r: Pick<FavoriteRow, "museum_artwork_id" | "community_artwork_id">) =>
  r.museum_artwork_id ?? communityRef(Number(r.community_artwork_id));

/** The ids of everything the member has saved (for the heart buttons). */
export async function listFavoriteRefs(userId: number): Promise<string[]> {
  const db = await getDb();
  const rows = await db.query<FavoriteRow>(
    `SELECT museum_artwork_id, community_artwork_id FROM favorites WHERE user_id = $1 ORDER BY created_at DESC, id DESC`,
    [userId],
  );
  return rows.map(refOf);
}

/** Saves a publicly visible artwork. Saving twice is harmless. */
export async function addFavorite(user: SessionUser, ref: unknown) {
  const t = target(ref);
  if (t.source === "museum") {
    if (!getArtwork(t.id)) throw new HttpError(404, NOT_FOUND);
  } else {
    // Only published works can be saved; hidden or missing works look the same.
    const work = await getWork(t.id);
    if (!work || work.status !== "published") throw new HttpError(404, NOT_FOUND);
  }
  const db = await getDb();
  const [{ n }] = await db.query<{ n: string | number }>(`SELECT count(*) AS n FROM favorites WHERE user_id = $1`, [user.id]);
  if (Number(n) >= MAX_FAVORITES) {
    throw new HttpError(429, `My Collection can hold up to ${MAX_FAVORITES} artworks. Remove one to make room.`);
  }
  // The unique constraints make concurrent double-saves a no-op.
  await db.query(
    `INSERT INTO favorites (user_id, museum_artwork_id, community_artwork_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
    [user.id, t.source === "museum" ? t.id : null, t.source === "community" ? t.id : null],
  );
}

/** Removes an artwork from the member's own collection. Removing twice is harmless. */
export async function removeFavorite(user: SessionUser, ref: unknown) {
  const t = target(ref);
  const db = await getDb();
  if (t.source === "museum") {
    await db.query(`DELETE FROM favorites WHERE user_id = $1 AND museum_artwork_id = $2`, [user.id, t.id]);
  } else {
    await db.query(`DELETE FROM favorites WHERE user_id = $1 AND community_artwork_id = $2`, [user.id, t.id]);
  }
}

export interface SavedEntry {
  saved: SavedArtwork;
  /** The same work in the gallery engine's shape, for the personal 3D rooms. */
  artwork: Artwork;
  artistName: string;
}

/**
 * The member's collection, most recently saved first. Community works that
 * have since been hidden or deleted are left out, as are museum works no
 * longer in the collection.
 */
export async function listSaved(userId: number): Promise<SavedEntry[]> {
  const db = await getDb();
  const rows = await db.query<FavoriteRow>(
    `SELECT museum_artwork_id, community_artwork_id, created_at FROM favorites
      WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT $2`,
    [userId, MAX_FAVORITES],
  );
  const communityIds = rows.filter((r) => r.community_artwork_id !== null).map((r) => Number(r.community_artwork_id));
  const works = new Map((await listPublishedByIds(communityIds)).map((w) => [w.id, w]));

  const entries: SavedEntry[] = [];
  for (const row of rows) {
    const savedAt = new Date(row.created_at).toISOString();
    if (row.museum_artwork_id !== null) {
      const art = getArtwork(row.museum_artwork_id);
      if (!art) continue;
      const artistName = getArtist(art.artistId)?.name ?? "";
      entries.push({
        artwork: art,
        artistName,
        saved: {
          ref: art.id,
          source: "museum",
          title: art.shortTitle,
          artistName,
          year: art.year,
          dateDisplay: art.dateDisplay,
          medium: art.medium,
          category: art.type,
          image: art.image,
          blurDataURL: art.blurDataURL,
          aspect: art.aspect,
          href: `/artworks/${art.id}`,
          unoptimized: false,
          savedAt,
        },
      });
    } else {
      const work = works.get(Number(row.community_artwork_id));
      if (!work) continue;
      entries.push({
        artwork: toGalleryArtwork(work, ""),
        artistName: work.artistName,
        saved: {
          ref: communityRef(work.id),
          source: "community",
          title: work.title,
          artistName: work.artistName,
          year: work.year,
          dateDisplay: String(work.year),
          medium: work.medium,
          category: work.category,
          image: communityImageUrl(work, "texture"),
          blurDataURL: work.blurDataURL,
          aspect: work.imageWidth / work.imageHeight,
          href: communityHref(work.id),
          unoptimized: true,
          savedAt,
        },
      });
    }
  }
  return entries;
}
