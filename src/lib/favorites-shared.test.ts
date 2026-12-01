import { describe, expect, it } from "vitest";
import { artworks } from "@/lib/data";
import { planExhibition } from "@/components/gallery3d/exhibition";
import { DOOR_W, DOOR_X, ROOM_W } from "@/components/gallery3d/layout";
import {
  parseFavoriteRef,
  personalExhibition,
  PERSONAL_MAX_ROOMS,
  PERSONAL_ROOM_SIZE,
  queryCollection,
  type SavedArtwork,
} from "./favorites-shared";
import type { Artwork } from "./types";

/** n distinct works, reusing the museum set with unique ids. */
const works = (n: number): Artwork[] => Array.from({ length: n }, (_, i) => ({ ...artworks[i % artworks.length], id: `work-${i}` }));

describe("artwork references", () => {
  it("accepts museum slugs and community ids only", () => {
    expect(parseFavoriteRef("the-bedroom")).toEqual({ source: "museum", id: "the-bedroom" });
    expect(parseFavoriteRef("community-12")).toEqual({ source: "community", id: 12 });
    for (const bad of ["", "The-Bedroom", "a b", "community-", "community-0", "community-01", "community-x", "-a", "a--b", 5, null, "x".repeat(121)]) {
      expect(parseFavoriteRef(bad)).toBeNull();
    }
  });
});

describe("personal 3D gallery", () => {
  it("has no rooms for an empty collection", () => {
    expect(personalExhibition([])).toEqual({ collections: [], artworks: [], hiddenCount: 0 });
  });

  it.each([1, 3, 7, 8, 15, 22, 40, 63])("hangs %i works across the right number of rooms", (count) => {
    const ex = personalExhibition(works(count));
    expect(ex.collections).toHaveLength(Math.ceil(count / PERSONAL_ROOM_SIZE));
    expect(ex.artworks.map((a) => a.id)).toEqual(works(count).map((a) => a.id));
    expect(ex.hiddenCount).toBe(0);
    const sizes = ex.collections.map((c) => ex.artworks.filter((a) => a.collection === c.id).length);
    // Shared out evenly: never more than one work of difference between rooms.
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(PERSONAL_ROOM_SIZE);
    expect(ex.collections[0].title).toBe("My Collection");
  });

  it("caps very large collections, keeping the most recently saved works", () => {
    const all = works(200);
    const ex = personalExhibition(all);
    const max = PERSONAL_ROOM_SIZE * PERSONAL_MAX_ROOMS;
    expect(ex.collections).toHaveLength(PERSONAL_MAX_ROOMS);
    expect(ex.artworks).toHaveLength(max);
    expect(ex.artworks.map((a) => a.id)).toEqual(all.slice(0, max).map((a) => a.id));
    expect(ex.hiddenCount).toBe(200 - max);
  });

  it("does not change the works it is given", () => {
    const input = works(3);
    personalExhibition(input);
    expect(input.every((a, i) => a.collection === artworks[i].collection)).toBe(true);
  });

  it("hangs every work on a wall without overlaps", () => {
    const ex = personalExhibition(works(PERSONAL_ROOM_SIZE * PERSONAL_MAX_ROOMS));
    const plan = planExhibition({ ...ex, artistName: () => "", detailHref: (id) => `/artworks/${id}` });
    expect(plan.placements).toHaveLength(ex.artworks.length);
    for (const room of plan.rooms) {
      const inRoom = plan.placements.filter((p) => p.room === room.index);
      for (const p of inRoom) {
        if (p.wall === "back") expect(p.position[0] + p.width / 2).toBeLessThan(DOOR_X - DOOR_W / 2);
        else expect(Math.abs(p.position[0])).toBeCloseTo(ROOM_W / 2, 0);
      }
      for (const side of ["left", "right"] as const) {
        const wall = inRoom.filter((p) => p.wall === side).sort((a, b) => a.position[2] - b.position[2]);
        for (let i = 1; i < wall.length; i++) {
          expect(wall[i].position[2] - wall[i].width / 2).toBeGreaterThan(wall[i - 1].position[2] + wall[i - 1].width / 2);
        }
      }
    }
  });
});

describe("collection search, filters and sorting", () => {
  const item = (p: Partial<SavedArtwork>): SavedArtwork => ({
    ref: "r",
    source: "museum",
    title: "T",
    artistName: "A",
    year: 1900,
    dateDisplay: "1900",
    medium: "Oil on canvas",
    category: "Painting",
    image: "/x.jpg",
    blurDataURL: "",
    aspect: 1,
    href: "/",
    unoptimized: false,
    savedAt: "2026-01-01T00:00:00.000Z",
    ...p,
  });
  const items = [
    item({ ref: "a", title: "Water Lilies", artistName: "Claude Monet", year: 1906, savedAt: "2026-01-03T00:00:00.000Z" }),
    item({ ref: "b", title: "Café at Night", artistName: "Zoë Painter", year: 2024, source: "community", category: "Drawing", medium: "Ink", savedAt: "2026-01-01T00:00:00.000Z" }),
    item({ ref: "c", title: "The Great Wave", artistName: "Katsushika Hokusai", year: 1831, category: "Print", medium: "Woodblock print", savedAt: "2026-01-02T00:00:00.000Z" }),
  ];
  const q = (p: Partial<Parameters<typeof queryCollection>[1]> = {}) =>
    queryCollection(items, { q: "", source: "", category: "", sort: "recent", ...p }).map((a) => a.ref);

  it("sorts", () => {
    expect(q()).toEqual(["a", "c", "b"]);
    expect(q({ sort: "oldest" })).toEqual(["b", "c", "a"]);
    expect(q({ sort: "title" })).toEqual(["b", "c", "a"]);
    expect(q({ sort: "artist" })).toEqual(["a", "c", "b"]);
    expect(q({ sort: "year-asc" })).toEqual(["c", "a", "b"]);
    expect(q({ sort: "year-desc" })).toEqual(["b", "a", "c"]);
  });

  it("searches across fields, ignoring case and accents", () => {
    expect(q({ q: "cafe" })).toEqual(["b"]);
    expect(q({ q: "MONET lilies" })).toEqual(["a"]);
    expect(q({ q: "woodblock" })).toEqual(["c"]);
    expect(q({ q: "nothing-like-this" })).toEqual([]);
  });

  it("filters by source and type", () => {
    expect(q({ source: "community" })).toEqual(["b"]);
    expect(q({ source: "museum", category: "Print" })).toEqual(["c"]);
  });
});
