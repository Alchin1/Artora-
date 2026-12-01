import type { Artwork, Collection } from "./types";

/**
 * My Collection — shared between the server, pages and the browser.
 *
 * A saved artwork is addressed by the same id the gallery engine uses:
 * a museum work's slug (e.g. "the-bedroom") or "community-<id>" for a
 * Community Gallery work.
 */

export const MAX_FAVORITES = 1000;
/** The personal 3D gallery hangs up to this many works per room… */
export const PERSONAL_ROOM_SIZE = 7;
/** …in up to this many rooms (the engine's 1–9 room shortcuts). */
export const PERSONAL_MAX_ROOMS = 9;

export type FavoriteSource = "museum" | "community";
export type FavoriteTarget = { source: "museum"; id: string } | { source: "community"; id: number };

export const communityRef = (id: number) => `community-${id}`;

/** Validates an artwork reference from a request; null when malformed. */
export function parseFavoriteRef(ref: unknown): FavoriteTarget | null {
  if (typeof ref !== "string" || ref.length === 0 || ref.length > 120) return null;
  const community = /^community-([1-9]\d{0,14})$/.exec(ref);
  if (community) return { source: "community", id: Number(community[1]) };
  if (ref.startsWith("community-")) return null;
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(ref) ? { source: "museum", id: ref } : null;
}

/** A saved artwork as shown on the My Collection page. */
export interface SavedArtwork {
  ref: string;
  source: FavoriteSource;
  title: string;
  artistName: string;
  year: number;
  dateDisplay: string;
  medium: string;
  /** Painting / Print for museum works; the member's category for community works. */
  category: string;
  image: string;
  blurDataURL: string;
  aspect: number;
  href: string;
  /** Community images are already sized by Artora and skip next/image optimisation. */
  unoptimized: boolean;
  savedAt: string;
}

export type CollectionSort = "recent" | "oldest" | "title" | "artist" | "year-desc" | "year-asc";

export interface CollectionQuery {
  q: string;
  source: "" | FavoriteSource;
  category: string;
  sort: CollectionSort;
}

export const sortOptions: { value: CollectionSort; label: string }[] = [
  { value: "recent", label: "Recently saved" },
  { value: "oldest", label: "First saved" },
  { value: "title", label: "Title A–Z" },
  { value: "artist", label: "Artist A–Z" },
  { value: "year-desc", label: "Newest works" },
  { value: "year-asc", label: "Oldest works" },
];

const fold = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Search, filter and sort for the My Collection page. */
export function queryCollection(items: SavedArtwork[], query: CollectionQuery): SavedArtwork[] {
  const terms = fold(query.q).split(/\s+/).filter(Boolean);
  const matches = items.filter((a) => {
    if (query.source && a.source !== query.source) return false;
    if (query.category && a.category !== query.category) return false;
    if (!terms.length) return true;
    const hay = fold(`${a.title} ${a.artistName} ${a.medium} ${a.dateDisplay} ${a.category}`);
    return terms.every((t) => hay.includes(t));
  });
  const byText = (k: "title" | "artistName") => (a: SavedArtwork, b: SavedArtwork) => a[k].localeCompare(b[k], "en", { sensitivity: "base" });
  const sorters: Record<CollectionSort, (a: SavedArtwork, b: SavedArtwork) => number> = {
    recent: (a, b) => b.savedAt.localeCompare(a.savedAt),
    oldest: (a, b) => a.savedAt.localeCompare(b.savedAt),
    title: byText("title"),
    artist: (a, b) => byText("artistName")(a, b) || byText("title")(a, b),
    "year-desc": (a, b) => b.year - a.year,
    "year-asc": (a, b) => a.year - b.year,
  };
  return matches.sort(sorters[query.sort] ?? sorters.recent);
}

const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
const walls = ["#efe9df", "#f1ebe2", "#ebe7e0", "#f3f1ec", "#e6e3dd"];

/**
 * Hangs a member's saved works (most recently saved first) as a private
 * exhibition. The number of rooms follows the collection's size, and works
 * are shared out evenly so no room is left with a single painting.
 */
export function personalExhibition(works: Artwork[], perRoom = PERSONAL_ROOM_SIZE, maxRooms = PERSONAL_MAX_ROOMS) {
  const roomCount = Math.min(maxRooms, Math.ceil(works.length / perRoom));
  const shown = Math.min(works.length, roomCount * perRoom);
  const collections: Collection[] = [];
  const artworks: Artwork[] = [];
  let next = 0;
  for (let r = 0; r < roomCount; r++) {
    const size = Math.floor(shown / roomCount) + (r < shown % roomCount ? 1 : 0);
    const id = `personal-room-${r + 1}`;
    const chunk = works.slice(next, next + size).map((a) => ({ ...a, collection: id }));
    next += size;
    collections.push({
      id,
      title: r === 0 ? "My Collection" : `My Collection ${roman[r]}`,
      subtitle: `My Collection · Room ${roman[r]}`,
      description: "Works you have saved, hung for you alone.",
      coverArtworkId: chunk[0].id,
      wall: walls[r % walls.length],
    });
    artworks.push(...chunk);
  }
  return { collections, artworks, hiddenCount: works.length - shown };
}
