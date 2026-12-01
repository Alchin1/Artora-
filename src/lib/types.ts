export type ArtworkType = "Painting" | "Print";

export type Era = "Old Masters" | "19th Century" | "Early Modern";

export interface MuseumSource {
  museum: string;
  /** Object page on the museum's website. */
  url: string;
  creditLine: string;
  referenceNumber: string;
  placeOfOrigin: string | null;
}

export interface Artwork {
  id: string;
  title: string;
  /** Short title used on labels; long print-series titles are trimmed. */
  shortTitle: string;
  artistId: string;
  /** Page-quality image (served through next/image). */
  image: string;
  /** Smaller image used as a WebGL texture in the 3D gallery. */
  texture: string;
  blurDataURL: string;
  dominantColor: string;
  altText: string;
  year: number;
  dateDisplay: string;
  medium: string;
  type: ArtworkType;
  era: Era;
  /** Dimensions as published by the museum. */
  dimensions: string;
  /** Physical size of the work, used to hang it at true scale. */
  sizeCm: { height: number; width: number };
  /** width / height */
  aspect: number;
  description: string;
  /** Who wrote the description: the museum (CC BY 4.0) or Artora. */
  descriptionSource: "museum" | "artora";
  collection: string;
  featured: boolean;
  source: MuseumSource;
}

export interface Artist {
  id: string;
  name: string;
  born: number;
  died: number;
  nationality: string;
  /** Movement or tradition, e.g. "Impressionism". */
  movement: string;
  discipline: "Painting" | "Printmaking";
  shortBio: string;
  fullBio: string[];
  /** A representative work shown in place of a portrait. */
  featuredWorkId: string;
  /** Museum agent id, used to link to the source record. */
  aicId: number;
}

export interface Collection {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  /** Artwork used as the banner / room hero. */
  coverArtworkId: string;
  /** Wall tone used for this room in the gallery. */
  wall: string;
}

export interface Exhibition {
  id: string;
  title: string;
  subtitle: string;
  status: "current" | "upcoming" | "past";
  startDate: string;
  endDate: string;
  location: string;
  description: string;
  coverArtworkId: string;
  artistIds: string[];
  artworkIds: string[];
}
