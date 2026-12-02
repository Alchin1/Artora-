import { describe, expect, it } from "vitest";
import { planExhibition } from "@/components/gallery3d/exhibition";
import { artworks as museumArtworks, collections as museumCollections } from "@/lib/data";
import { toRoman, type CommunityWork } from "./community-shared";
import { filterArtworks } from "./filters";
import { buildCatalogue, myCollectionView, parseGallerySource, viewFor } from "./gallery-catalogue";

const work = (id: number, p: Partial<CommunityWork> = {}): CommunityWork => ({
  id,
  userId: 7,
  title: `Study ${id}`,
  artistName: "Mira Okafor",
  description: "A member's work.",
  year: 2024,
  medium: "Acrylic on canvas",
  heightCm: 60,
  widthCm: 50,
  category: "Painting",
  imageWidth: 1000,
  imageHeight: 1200,
  imageVersion: 1,
  blurDataURL: "",
  dominantColor: "#888888",
  status: "published",
  submittedBy: "Mira",
  createdAt: "2026-11-30T00:00:00.000Z",
  updatedAt: "2026-11-30T00:00:00.000Z",
  ...p,
});
const works = (n: number) => Array.from({ length: n }, (_, i) => work(n - i));

describe("Virtual Gallery catalogue", () => {
  it("shows museum and community works together, museum rooms first", () => {
    const cat = buildCatalogue(works(7));
    expect(cat.all.artworks).toHaveLength(museumArtworks.length + 7);
    expect(cat.all.collections.slice(0, museumCollections.length)).toEqual(museumCollections);
    expect(cat.all.collections.slice(museumCollections.length).map((c) => c.title)).toEqual(["Community", "Community II"]);
    expect(cat.museum.artworks).toEqual(museumArtworks);
    expect(cat.community.artworks.every((a) => a.id.startsWith("community-"))).toBe(true);
  });

  it("keeps the museum rooms and their hangs unchanged", () => {
    const museumPlan = planExhibition(buildCatalogue([]).museum);
    const allPlan = planExhibition(buildCatalogue(works(23)).all);
    const museumInAll = allPlan.placements.filter((p) => p.room < museumCollections.length);
    // Same works on the same walls of the same rooms…
    expect(museumInAll.map((p) => [p.artwork.id, p.room, p.wall])).toEqual(museumPlan.placements.map((p) => [p.artwork.id, p.room, p.wall]));
    // …at the same places, except that the last museum room now has a doorway
    // on to the Community rooms, so its back-wall work moves clear of it.
    const lastBack = (p: { room: number; wall: string }) => p.room === museumCollections.length - 1 && p.wall === "back";
    museumInAll.forEach((p, i) => {
      if (!lastBack(p)) expect(p.position).toEqual(museumPlan.placements[i].position);
    });
  });

  it("adds a community room for every five works, without limit", () => {
    for (const n of [0, 1, 5, 6, 12, 48, 200]) {
      const cat = buildCatalogue(works(n));
      expect(cat.community.collections).toHaveLength(Math.ceil(n / 5));
      expect(cat.community.artworks).toHaveLength(n);
      expect(cat.all.collections).toHaveLength(museumCollections.length + Math.ceil(n / 5));
    }
    expect(buildCatalogue(works(200)).community.collections.at(-1)!.title).toBe("Community XL");
  });

  it("hangs every community work on a wall", () => {
    const plan = planExhibition(buildCatalogue(works(48)).all);
    expect(plan.placements).toHaveLength(museumArtworks.length + 48);
    expect(new Set(plan.placements.map((p) => p.artwork.id)).size).toBe(plan.placements.length);
  });

  it("never shows a work twice or a hidden work", () => {
    const cat = buildCatalogue([work(1), work(1), work(2, { status: "hidden" }), work(3)]);
    expect(cat.community.artworks.map((a) => a.id)).toEqual(["community-1", "community-3"]);
    expect(cat.byId.has("community-2")).toBe(false);
  });

  it("names community artists and links to the right pages", () => {
    const cat = buildCatalogue([work(4)]);
    const art = cat.community.artworks[0];
    expect(cat.all.artistName(art.artistId)).toBe("Mira Okafor");
    expect(cat.all.detailHref(art.id)).toBe("/community/4");
    expect(cat.all.artistName(museumArtworks[0].artistId)).not.toBe("");
    expect(cat.all.detailHref(museumArtworks[0].id)).toBe(`/artworks/${museumArtworks[0].id}`);
  });

  it("hangs My Collection from saved museum and community works, skipping missing ones", () => {
    const cat = buildCatalogue([work(9), work(8)]);
    const view = myCollectionView(cat, ["community-8", museumArtworks[3].id, "community-404", "community-8"]);
    expect(view.artworks.map((a) => a.id)).toEqual(["community-8", museumArtworks[3].id]);
    expect(view.collections).toHaveLength(1);
    expect(viewFor(cat, "mine", []).artworks).toEqual([]);
    expect(viewFor(cat, "community", []).artworks).toHaveLength(2);
  });

  it("defaults to All Artworks", () => {
    expect(parseGallerySource(null)).toBe("all");
    expect(parseGallerySource("bogus")).toBe("all");
    expect(parseGallerySource("mine")).toBe("mine");
  });

  it("searches community works by their artist in the 2D views", () => {
    const cat = buildCatalogue([work(5), work(6, { artistName: "Jon Lee" })]);
    const found = filterArtworks({ room: "all", query: "okafor" }, cat.all.artworks, cat.all.artistName);
    expect(found.map((a) => a.id)).toEqual(["community-5"]);
  });

  it("writes room numbers in Roman numerals", () => {
    expect([1, 4, 9, 14, 40, 49].map(toRoman)).toEqual(["I", "IV", "IX", "XIV", "XL", "XLIX"]);
  });
});
