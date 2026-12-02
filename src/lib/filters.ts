import type { Artwork } from "./types";
import { artworks as allArtworks, getArtist } from "./data";

export type Sort = "curated" | "newest" | "oldest" | "title";

export interface ArtworkFilters {
  /** Collection id, or "all". */
  room: string;
  artist?: string;
  type?: string;
  era?: string;
  query?: string;
  sort?: Sort;
}

const sorters: Record<Sort, (a: Artwork, b: Artwork) => number> = {
  curated: (a, b) => Number(b.featured) - Number(a.featured),
  newest: (a, b) => b.year - a.year,
  oldest: (a, b) => a.year - b.year,
  title: (a, b) => a.shortTitle.localeCompare(b.shortTitle),
};

/** Filters and sorts artworks for the gallery views. Pure, so it is easy to test. */
export function filterArtworks(
  f: ArtworkFilters,
  source: Artwork[] = allArtworks,
  artistName: (artistId: string) => string = (id) => getArtist(id)?.name ?? "",
): Artwork[] {
  const q = f.query?.trim().toLowerCase() ?? "";
  return source
    .filter((a) => f.room === "all" || a.collection === f.room)
    .filter((a) => !f.artist || a.artistId === f.artist)
    .filter((a) => !f.type || a.type === f.type)
    .filter((a) => !f.era || a.era === f.era)
    .filter(
      (a) =>
        !q ||
        [a.title, a.dateDisplay, a.medium, artistName(a.artistId)].some((s) => s.toLowerCase().includes(q)),
    )
    .sort(sorters[f.sort ?? "curated"]);
}
