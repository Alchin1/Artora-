import { describe, expect, it } from "vitest";
import { artworks } from "./data";
import { filterArtworks } from "./filters";

describe("filterArtworks", () => {
  it("returns every work for the 'all' room", () => {
    expect(filterArtworks({ room: "all" })).toHaveLength(artworks.length);
  });

  it("filters by room, artist, type and era", () => {
    expect(filterArtworks({ room: "ink-and-silence" }).every((a) => a.collection === "ink-and-silence")).toBe(true);
    expect(filterArtworks({ room: "all", artist: "claude-monet" }).every((a) => a.artistId === "claude-monet")).toBe(true);
    expect(filterArtworks({ room: "all", type: "Print" }).every((a) => a.type === "Print")).toBe(true);
    expect(filterArtworks({ room: "all", era: "Old Masters" }).every((a) => a.year < 1800)).toBe(true);
  });

  it("searches titles, artist names and media case-insensitively", () => {
    expect(filterArtworks({ room: "all", query: "SEURAT" }).map((a) => a.id)).toContain("a-sunday-on-la-grande-jatte");
    expect(filterArtworks({ room: "all", query: "woodblock" }).length).toBeGreaterThan(0);
    expect(filterArtworks({ room: "all", query: "no such thing" })).toHaveLength(0);
  });

  it("sorts by date and title", () => {
    const newest = filterArtworks({ room: "all", sort: "newest" });
    expect(newest[0].year).toBeGreaterThanOrEqual(newest.at(-1)!.year);
    const titles = filterArtworks({ room: "all", sort: "title" }).map((a) => a.shortTitle);
    expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b)));
  });

  it("puts featured works first in curated order", () => {
    const curated = filterArtworks({ room: "all" });
    const firstPlain = curated.findIndex((a) => !a.featured);
    expect(curated.slice(firstPlain).some((a) => a.featured)).toBe(false);
  });
});
