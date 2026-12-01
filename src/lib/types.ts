export type Medium =
  | "Oil on canvas"
  | "Acrylic on linen"
  | "Ink on paper"
  | "Gouache on paper"
  | "Archival pigment print"
  | "Bronze"
  | "Mixed media";

export type Era = "Contemporary" | "Late Modern" | "Emerging";

/** Visual recipe used by scripts/generate-art.ts to render the demo image. */
export type ArtStyle =
  | "field"
  | "horizon"
  | "geometric"
  | "orbit"
  | "lines"
  | "blocks"
  | "ink"
  | "dots"
  | "shadow"
  | "form";

export interface Artwork {
  id: string;
  title: string;
  artistId: string;
  image: string;
  year: number;
  medium: Medium;
  era: Era;
  /** Physical size, e.g. "120 × 90 cm" */
  dimensions: string;
  /** Width / height of the piece, used to size frames before images load. */
  aspect: number;
  /** Price in USD; null means "Not for sale". */
  price: number | null;
  description: string;
  collection: string;
  featured: boolean;
  art: { style: ArtStyle; palette: string[]; seed: number };
}

export interface Artist {
  id: string;
  name: string;
  portrait: string;
  shortBio: string;
  fullBio: string[];
  specialty: string;
  discipline: "Painting" | "Works on paper" | "Photography" | "Sculpture";
  based: string;
  born: number;
  quote: string;
  palette: string[];
}

export interface Collection {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  /** Artwork used as the banner / room hero. */
  coverArtworkId: string;
  /** Wall tone used for this room in the virtual gallery. */
  wall: string;
}

export interface Exhibition {
  id: string;
  title: string;
  subtitle: string;
  status: "current" | "upcoming" | "past";
  startDate: string;
  endDate: string;
  curator: string;
  location: string;
  description: string;
  coverArtworkId: string;
  artistIds: string[];
  artworkIds: string[];
}
