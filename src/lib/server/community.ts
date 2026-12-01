import "server-only";
import { randomUUID } from "node:crypto";
import {
  MAX_ARTWORKS_PER_USER,
  MAX_SUBMISSIONS_PER_DAY,
  REPORT_HIDE_THRESHOLD,
  type ArtworkFields,
  type ArtworkStatus,
} from "@/lib/accounts";
import type { CommunityWork } from "@/lib/community-shared";
import type { SessionUser } from "./auth";
import { getDb } from "./db";
import { HttpError } from "./http";
import { getObjectStore } from "./objects";
import { processUpload } from "./images";

type Row = {
  id: string | number;
  user_id: string | number;
  title: string;
  artist_name: string;
  description: string;
  year: number;
  medium: string;
  height_cm: string | number;
  width_cm: string | number;
  category: CommunityWork["category"];
  image_key: string;
  texture_key: string;
  image_width: number;
  image_height: number;
  image_version: number;
  blur_data_url: string;
  dominant_color: string;
  status: ArtworkStatus;
  created_at: string | Date;
  updated_at: string | Date;
  display_name: string;
};

const SELECT = `SELECT a.*, u.display_name FROM community_artworks a JOIN users u ON u.id = a.user_id`;

function toWork(r: Row): CommunityWork {
  return {
    id: Number(r.id),
    userId: Number(r.user_id),
    title: r.title,
    artistName: r.artist_name,
    description: r.description,
    year: r.year,
    medium: r.medium,
    heightCm: Number(r.height_cm),
    widthCm: Number(r.width_cm),
    category: r.category,
    imageWidth: r.image_width,
    imageHeight: r.image_height,
    imageVersion: r.image_version,
    blurDataURL: r.blur_data_url,
    dominantColor: r.dominant_color,
    status: r.status,
    submittedBy: r.display_name,
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

const parseId = (id: string | number) => {
  const n = Number(id);
  if (!Number.isSafeInteger(n) || n <= 0) throw new HttpError(404, "Artwork not found.");
  return n;
};

async function getRow(id: string | number) {
  const db = await getDb();
  const rows = await db.query<Row>(`${SELECT} WHERE a.id = $1`, [parseId(id)]);
  return rows[0] ?? null;
}

/** Published works are public; a work hidden after reports is visible only to its owner. */
export const canView = (w: Pick<CommunityWork, "status" | "userId">, viewer: SessionUser | null) =>
  w.status === "published" || (!!viewer && viewer.id === w.userId);

export async function getWork(id: string | number) {
  const row = await getRow(id);
  return row ? toWork(row) : null;
}

/** Internal: storage keys for streaming images. */
export async function getImageKeys(id: string | number) {
  const row = await getRow(id);
  return row ? { work: toWork(row), image: row.image_key, texture: row.texture_key } : null;
}

export async function listPublished(): Promise<CommunityWork[]> {
  const db = await getDb();
  const rows = await db.query<Row>(`${SELECT} WHERE a.status = 'published' ORDER BY a.created_at DESC, a.id DESC LIMIT 200`);
  return rows.map(toWork);
}

/** Published works among the given ids (hidden and deleted works are left out). */
export async function listPublishedByIds(ids: number[]): Promise<CommunityWork[]> {
  if (ids.length === 0) return [];
  const db = await getDb();
  const rows = await db.query<Row>(`${SELECT} WHERE a.id = ANY($1::bigint[]) AND a.status = 'published'`, [ids]);
  return rows.map(toWork);
}

export async function listForUser(userId: number): Promise<CommunityWork[]> {
  const db = await getDb();
  const rows = await db.query<Row>(`${SELECT} WHERE a.user_id = $1 ORDER BY a.created_at DESC`, [userId]);
  return rows.map(toWork);
}

async function storeImages(userId: number, file: File) {
  const processed = await processUpload(file);
  const folder = `community/${userId}/${randomUUID()}`;
  const keys = { image: `${folder}/image.jpg`, texture: `${folder}/texture.jpg` };
  const store = getObjectStore();
  await Promise.all([store.put(keys.image, processed.image, "image/jpeg"), store.put(keys.texture, processed.texture, "image/jpeg")]);
  return { processed, keys };
}

export async function createWork(user: SessionUser, fields: ArtworkFields, file: File) {
  const db = await getDb();
  const [{ total, recent }] = await db.query<{ total: string | number; recent: string | number }>(
    `SELECT count(*) AS total, count(*) FILTER (WHERE created_at > now() - interval '1 day') AS recent
       FROM community_artworks WHERE user_id = $1`,
    [user.id],
  );
  if (Number(total) >= MAX_ARTWORKS_PER_USER) {
    throw new HttpError(429, `You can have up to ${MAX_ARTWORKS_PER_USER} artworks. Please remove one before adding another.`);
  }
  if (Number(recent) >= MAX_SUBMISSIONS_PER_DAY) {
    throw new HttpError(429, `You can submit up to ${MAX_SUBMISSIONS_PER_DAY} artworks a day. Please try again tomorrow.`);
  }

  const { processed, keys } = await storeImages(user.id, file);
  try {
    const rows = await db.query<{ id: string | number }>(
      `INSERT INTO community_artworks
        (user_id, title, artist_name, description, year, medium, height_cm, width_cm, category,
         image_key, texture_key, image_width, image_height, blur_data_url, dominant_color, rights_confirmed_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15, now())
       RETURNING id`,
      [
        user.id,
        fields.title,
        fields.artistName,
        fields.description,
        fields.year,
        fields.medium,
        fields.heightCm,
        fields.widthCm,
        fields.category,
        keys.image,
        keys.texture,
        processed.width,
        processed.height,
        processed.blurDataURL,
        processed.dominantColor,
      ],
    );
    return Number(rows[0].id);
  } catch (error) {
    await getObjectStore().delete([keys.image, keys.texture]).catch(() => {});
    throw error;
  }
}

async function ownedRow(user: SessionUser, id: string | number) {
  const row = await getRow(id);
  // Same response whether it doesn't exist or isn't yours, so ids can't be probed.
  if (!row || Number(row.user_id) !== user.id) throw new HttpError(404, "Artwork not found.");
  return row;
}

/** Updates a work. Changes are live immediately; a work hidden after reports stays hidden. */
export async function updateWork(user: SessionUser, id: string | number, fields: ArtworkFields, file: File | null) {
  const row = await ownedRow(user, id);
  const db = await getDb();
  const upload = file ? await storeImages(user.id, file) : null;
  try {
    await db.query(
      `UPDATE community_artworks SET
         title = $2, artist_name = $3, description = $4, year = $5, medium = $6,
         height_cm = $7, width_cm = $8, category = $9,
         image_key = COALESCE($10, image_key), texture_key = COALESCE($11, texture_key),
         image_width = COALESCE($12, image_width), image_height = COALESCE($13, image_height),
         blur_data_url = COALESCE($14, blur_data_url), dominant_color = COALESCE($15, dominant_color),
         image_version = image_version + CASE WHEN $10::text IS NULL THEN 0 ELSE 1 END,
         rights_confirmed_at = now(), updated_at = now()
       WHERE id = $1`,
      [
        row.id,
        fields.title,
        fields.artistName,
        fields.description,
        fields.year,
        fields.medium,
        fields.heightCm,
        fields.widthCm,
        fields.category,
        upload?.keys.image ?? null,
        upload?.keys.texture ?? null,
        upload?.processed.width ?? null,
        upload?.processed.height ?? null,
        upload?.processed.blurDataURL ?? null,
        upload?.processed.dominantColor ?? null,
      ],
    );
  } catch (error) {
    if (upload) await getObjectStore().delete([upload.keys.image, upload.keys.texture]).catch(() => {});
    throw error;
  }
  if (upload) await getObjectStore().delete([row.image_key, row.texture_key]).catch(() => {});
}

export async function deleteWork(user: SessionUser, id: string | number) {
  const row = await ownedRow(user, id);
  const db = await getDb();
  await db.query(`DELETE FROM community_artworks WHERE id = $1`, [row.id]);
  await getObjectStore().delete([row.image_key, row.texture_key]).catch(() => {});
}

/**
 * Records a report from a visitor. Each visitor (signed-in member or,
 * otherwise, hashed IP) counts once per work; once REPORT_HIDE_THRESHOLD
 * different visitors have reported a work it is hidden from the public.
 */
export async function reportWork(id: string | number, reporterKey: string, reason: string, details: string) {
  const row = await getRow(id);
  if (!row || row.status !== "published") throw new HttpError(404, "Artwork not found.");
  const db = await getDb();
  await db.query(
    `INSERT INTO artwork_reports (artwork_id, reporter_key, reason, details) VALUES ($1, $2, $3, $4)
     ON CONFLICT (artwork_id, reporter_key) DO NOTHING`,
    [row.id, reporterKey, reason, details],
  );
  const [{ n }] = await db.query<{ n: string | number }>(`SELECT count(*) AS n FROM artwork_reports WHERE artwork_id = $1`, [row.id]);
  if (Number(n) >= REPORT_HIDE_THRESHOLD) {
    await db.query(`UPDATE community_artworks SET status = 'hidden', updated_at = now() WHERE id = $1 AND status = 'published'`, [row.id]);
    return { hidden: true };
  }
  return { hidden: false };
}

export async function reportCount(id: number) {
  const db = await getDb();
  const [{ n }] = await db.query<{ n: string | number }>(`SELECT count(*) AS n FROM artwork_reports WHERE artwork_id = $1`, [id]);
  return Number(n);
}

/** Removes every stored image belonging to a user (their rows cascade with the account). */
export async function deleteUserImages(userId: number) {
  const db = await getDb();
  const rows = await db.query<{ image_key: string; texture_key: string }>(
    `SELECT image_key, texture_key FROM community_artworks WHERE user_id = $1`,
    [userId],
  );
  const keys = rows.flatMap((r) => [r.image_key, r.texture_key]);
  if (keys.length) await getObjectStore().delete(keys).catch(() => {});
  return rows.length;
}
