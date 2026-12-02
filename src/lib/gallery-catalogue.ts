import { artworks as museumArtworks, collections as museumCollections, getArtist } from "./data";
import { communityExhibition, communityHref, isCommunityId, toGalleryArtwork, type CommunityWork } from "./community-shared";
import { personalExhibition } from "./favorites-shared";
import type { Artwork, Collection } from "./types";

/**
 * Everything the main Virtual Gallery can show: the museum rooms, then the
 * Community Gallery's rooms (added automatically as members publish work),
 * and the visitor's own saved works. Both the 3D engine and the 2D views
 * read from this one catalogue, so filters behave the same in each.
 */

export type GallerySource = "all" | "museum" | "community" | "mine";

export const gallerySources: { id: GallerySource; label: string }[] = [
  { id: "all", label: "All Artworks" },
  { id: "museum", label: "Museum Collection" },
  { id: "community", label: "Community Artworks" },
  { id: "mine", label: "My Collection" },
];

export const parseGallerySource = (v: string | null | undefined): GallerySource =>
  gallerySources.some((s) => s.id === v) ? (v as GallerySource) : "all";

export interface GalleryView {
  collections: Collection[];
  artworks: Artwork[];
  artistName: (artistId: string) => string;
  detailHref: (artworkId: string) => string;
  /** Saved works that could not be hung (very large collections). */
  hiddenCount?: number;
}

export interface GalleryCatalogue {
  museum: GalleryView;
  community: GalleryView;
  all: GalleryView;
  /** Every work by id, for resolving saved works. */
  byId: Map<string, Artwork>;
  artistName: (artistId: string) => string;
  detailHref: (artworkId: string) => string;
}

const COMMUNITY_PREFIX = "community-";

export function buildCatalogue(community: CommunityWork[]): GalleryCatalogue {
  // A work can only appear once, however the list was assembled.
  const unique = [...new Map(community.filter((w) => w.status === "published").map((w) => [w.id, w])).values()];
  const c = communityExhibition(unique);
  const artistName = (id: string) => c.names.get(id) ?? getArtist(id)?.name ?? "";
  const detailHref = (id: string) => (isCommunityId(id) ? communityHref(Number(id.slice(COMMUNITY_PREFIX.length))) : `/artworks/${id}`);
  const view = (collections: Collection[], artworks: Artwork[]): GalleryView => ({ collections, artworks, artistName, detailHref });
  return {
    museum: view(museumCollections, museumArtworks),
    community: view(c.collections, c.artworks),
    // Museum rooms keep their places and hangs; community rooms follow them.
    all: view([...museumCollections, ...c.collections], [...museumArtworks, ...c.artworks]),
    byId: new Map([...museumArtworks, ...unique.map((w) => toGalleryArtwork(w, ""))].map((a) => [a.id, a])),
    artistName,
    detailHref,
  };
}

/** The visitor's saved works (ids most recently saved first) hung as their own rooms. */
export function myCollectionView(catalogue: GalleryCatalogue, savedIds: Iterable<string>): GalleryView {
  const works = [...new Set(savedIds)].map((id) => catalogue.byId.get(id)).filter((a): a is Artwork => !!a);
  const { collections, artworks, hiddenCount } = personalExhibition(works);
  return { collections, artworks, hiddenCount, artistName: catalogue.artistName, detailHref: catalogue.detailHref };
}

export function viewFor(catalogue: GalleryCatalogue, source: GallerySource, savedIds: Iterable<string>): GalleryView {
  return source === "mine" ? myCollectionView(catalogue, savedIds) : catalogue[source];
}
