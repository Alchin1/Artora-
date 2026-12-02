import type { Artwork, Collection } from "./types";
import { formatDimensions, type ArtworkCategory, type ArtworkStatus } from "./accounts";

/** A community artwork as sent to pages and the browser (no storage keys or emails). */
export interface CommunityWork {
  id: number;
  userId: number;
  title: string;
  artistName: string;
  description: string;
  year: number;
  medium: string;
  heightCm: number;
  widthCm: number;
  category: ArtworkCategory;
  imageWidth: number;
  imageHeight: number;
  imageVersion: number;
  blurDataURL: string;
  dominantColor: string;
  status: ArtworkStatus;
  submittedBy: string;
  createdAt: string;
  updatedAt: string;
}

export const communityImageUrl = (w: Pick<CommunityWork, "id" | "imageVersion">, variant: "image" | "texture" = "image") =>
  `/api/community/images/${w.id}/${variant}?v=${w.imageVersion}`;

export const communityHref = (id: number) => `/community/${id}`;

const artistSlug = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "artist";

export const statusLabel: Record<ArtworkStatus, string> = {
  published: "Published",
  hidden: "Hidden after reports",
};

const COMMUNITY_PREFIX = "community-";
export const isCommunityId = (id: string) => id.startsWith(COMMUNITY_PREFIX);

/**
 * Adapts a community work to the Artwork shape used by the 3D gallery
 * engine and shared UI, so both collections render through one engine.
 */
export function toGalleryArtwork(w: CommunityWork, room: string): Artwork {
  const aspect = w.imageWidth / w.imageHeight;
  const flat = ["Drawing", "Printmaking", "Photography"].includes(w.category);
  return {
    id: `${COMMUNITY_PREFIX}${w.id}`,
    title: w.title,
    shortTitle: w.title,
    // One member may share works by different artists, so the name is part of the id.
    artistId: `${COMMUNITY_PREFIX}artist-${w.userId}-${artistSlug(w.artistName)}`,
    image: communityImageUrl(w, "image"),
    texture: communityImageUrl(w, "texture"),
    blurDataURL: w.blurDataURL,
    dominantColor: w.dominantColor,
    altText: `${w.title}, by ${w.artistName}`,
    year: w.year,
    dateDisplay: String(w.year),
    medium: w.medium,
    type: flat ? "Print" : "Painting",
    era: "Early Modern",
    dimensions: formatDimensions(w.heightCm, w.widthCm),
    // Use the image's proportions; the stated height sets the scale.
    sizeCm: { height: w.heightCm, width: w.heightCm * aspect },
    aspect,
    description: w.description,
    descriptionSource: "artora",
    collection: room,
    featured: false,
    source: {
      museum: "Artora Community",
      url: communityHref(w.id),
      creditLine: `Submitted by ${w.submittedBy}`,
      referenceNumber: `C-${w.id}`,
      placeOfOrigin: null,
    },
  };
}

const walls = ["#efe9df", "#ebe7e0", "#f1ebe2", "#f3f1ec", "#e6e3dd"];

/** Roman numerals for room names (I, II, … XL, …). */
export function toRoman(n: number) {
  const table: [number, string][] = [
    [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
    [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
  ];
  let out = "";
  for (const [v, r] of table) {
    while (n >= v) {
      out += r;
      n -= v;
    }
  }
  return out;
}

/**
 * Hangs published community works in rooms of five (one per gallery
 * spotlight), newest first. Rooms are added as the community grows.
 */
export function communityExhibition(works: CommunityWork[], perRoom = 5) {
  const collections: Collection[] = [];
  const artworks: Artwork[] = [];
  const roman = (i: number) => toRoman(i + 1);
  for (let i = 0; i < works.length; i += perRoom) {
    const id = `community-room-${collections.length + 1}`;
    const chunk = works.slice(i, i + perRoom).map((w) => toGalleryArtwork(w, id));
    collections.push({
      id,
      title: collections.length === 0 ? "Community" : `Community ${roman(collections.length)}`,
      subtitle: `Community · Room ${roman(collections.length)}`,
      description: "New work shared by Artora's members.",
      coverArtworkId: chunk[0].id,
      wall: walls[collections.length % walls.length],
    });
    artworks.push(...chunk);
  }
  const names = new Map(works.map((w) => [toGalleryArtwork(w, "").artistId, w.artistName]));
  return { collections, artworks, names };
}
