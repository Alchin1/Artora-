import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { artists, artworks, collections, exhibitions, getRelatedArtworks } from "./index";

const publicDir = join(process.cwd(), "public");

describe("collection data", () => {
  it("has unique ids", () => {
    for (const list of [artworks, artists, collections, exhibitions]) {
      const ids = list.map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("links every artwork to a real artist and collection", () => {
    const artistIds = new Set(artists.map((a) => a.id));
    const collectionIds = new Set(collections.map((c) => c.id));
    for (const a of artworks) {
      expect(artistIds.has(a.artistId), `${a.id} → ${a.artistId}`).toBe(true);
      expect(collectionIds.has(a.collection), `${a.id} → ${a.collection}`).toBe(true);
    }
  });

  it("ships an image and a 3D texture for every artwork", () => {
    for (const a of artworks) {
      expect(existsSync(join(publicDir, a.image)), a.image).toBe(true);
      expect(existsSync(join(publicDir, a.texture)), a.texture).toBe(true);
      expect(a.blurDataURL).toMatch(/^data:image\/jpeg;base64,/);
    }
  });

  it("credits a public museum source for every artwork", () => {
    for (const a of artworks) {
      expect(a.source.url).toMatch(/^https:\/\/www\.artic\.edu\/artworks\/\d+$/);
      expect(a.source.creditLine.length).toBeGreaterThan(5);
      expect(a.description.length).toBeGreaterThan(80);
      expect(a.altText.length).toBeGreaterThan(5);
    }
  });

  it("has sensible physical sizes and proportions", () => {
    for (const a of artworks) {
      expect(a.sizeCm.height).toBeGreaterThan(10);
      expect(a.sizeCm.width).toBeGreaterThan(10);
      expect(a.aspect).toBeGreaterThan(0.3);
      expect(a.aspect).toBeLessThan(3);
    }
  });

  it("gives every artist works in the collection and a valid featured work", () => {
    for (const artist of artists) {
      expect(artworks.some((a) => a.artistId === artist.id), artist.id).toBe(true);
      expect(artworks.find((a) => a.id === artist.featuredWorkId)?.artistId).toBe(artist.id);
      expect(artist.died).toBeGreaterThan(artist.born);
    }
  });

  it("references only existing works and artists in exhibitions and collections", () => {
    const ids = new Set(artworks.map((a) => a.id));
    const artistIds = new Set(artists.map((a) => a.id));
    for (const c of collections) expect(ids.has(c.coverArtworkId)).toBe(true);
    for (const e of exhibitions) {
      expect(ids.has(e.coverArtworkId)).toBe(true);
      e.artworkIds.forEach((id) => expect(ids.has(id), id).toBe(true));
      e.artistIds.forEach((id) => expect(artistIds.has(id), id).toBe(true));
      expect(new Date(e.endDate) > new Date(e.startDate)).toBe(true);
    }
  });

  it("returns related works by the same artist first, never the work itself", () => {
    const related = getRelatedArtworks("water-lilies");
    expect(related.map((r) => r.id)).not.toContain("water-lilies");
    expect(related[0].artistId).toBe("claude-monet");
  });
});
