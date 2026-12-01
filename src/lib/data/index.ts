import { artists } from "./artists";
import { artworks } from "./artworks";
import { collections, exhibitions } from "./collections";

export { artists, artworks, collections, exhibitions };

export const getArtwork = (id: string) => artworks.find((a) => a.id === id);
export const getArtist = (id: string) => artists.find((a) => a.id === id);
export const getCollection = (id: string) => collections.find((c) => c.id === id);

export const getArtworksByArtist = (artistId: string) =>
  artworks.filter((a) => a.artistId === artistId);

export const getArtworksByCollection = (collectionId: string) =>
  artworks.filter((a) => a.collection === collectionId);

export const getExhibitionsForArtist = (artistId: string) =>
  exhibitions.filter((e) => e.artistIds.includes(artistId));

export const featuredArtworks = () => artworks.filter((a) => a.featured);

/** Works by the same artist first, then from the same collection. */
export function getRelatedArtworks(id: string, limit = 4) {
  const art = getArtwork(id);
  if (!art) return [];
  const sameArtist = artworks.filter((a) => a.id !== id && a.artistId === art.artistId);
  const sameCollection = artworks.filter(
    (a) => a.id !== id && a.artistId !== art.artistId && a.collection === art.collection,
  );
  return [...sameArtist, ...sameCollection].slice(0, limit);
}
