import { createContext, useContext } from "react";
import { artworks as museumArtworks, collections as museumCollections, getArtist } from "@/lib/data";
import type { Artwork, Collection } from "@/lib/types";
import { hangRoom, planRooms, type Placement, type RoomPlan } from "./layout";

/**
 * What the 3D engine shows: a set of rooms (collections) and the works
 * hung in them. The museum collection and the Community Gallery are both
 * exhibitions, rendered by the same engine.
 */
export interface Exhibition {
  collections: Collection[];
  artworks: Artwork[];
  artistName: (artistId: string) => string;
  detailHref: (artworkId: string) => string;
}

export interface ExhibitionPlan extends Exhibition {
  rooms: RoomPlan[];
  placements: Placement[];
  byId: Map<string, Artwork>;
}

export function planExhibition(ex: Exhibition): ExhibitionPlan {
  const rooms = planRooms(ex.collections);
  const placements = rooms.flatMap((room) =>
    hangRoom(
      ex.artworks.filter((a) => a.collection === room.collection.id),
      room,
    ),
  );
  return { ...ex, rooms, placements, byId: new Map(ex.artworks.map((a) => [a.id, a])) };
}

export const museumExhibition: Exhibition = {
  collections: museumCollections,
  artworks: museumArtworks,
  artistName: (id) => getArtist(id)?.name ?? "",
  detailHref: (id) => `/artworks/${id}`,
};

let museumPlan: ExhibitionPlan | null = null;
export const getMuseumPlan = () => (museumPlan ??= planExhibition(museumExhibition));

export const ExhibitionContext = createContext<ExhibitionPlan | null>(null);

export function useExhibition(): ExhibitionPlan {
  return useContext(ExhibitionContext) ?? getMuseumPlan();
}
