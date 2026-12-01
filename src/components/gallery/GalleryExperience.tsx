"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Footprints, LayoutGrid, Maximize2, RotateCcw, Search } from "lucide-react";
import type { Artwork } from "@/lib/types";
import { artists, artworks, collections, getArtist, getCollection } from "@/lib/data";
import { cn, formatPrice } from "@/lib/utils";
import { GalleryRoom } from "./GalleryRoom";
import { ArtworkLightbox } from "./ArtworkLightbox";
import { FilterSelect } from "./FilterSelect";
import { EmptyState } from "@/components/ui/EmptyState";

type View = "walk" | "grid";
type Sort = "curated" | "newest" | "oldest" | "price-asc" | "price-desc" | "title";

const mediums = Array.from(new Set(artworks.map((a) => a.medium))).sort();
const eras = Array.from(new Set(artworks.map((a) => a.era))).sort();

const sorters: Record<Sort, (a: Artwork, b: Artwork) => number> = {
  curated: (a, b) => Number(b.featured) - Number(a.featured),
  newest: (a, b) => b.year - a.year,
  oldest: (a, b) => a.year - b.year,
  "price-asc": (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity),
  "price-desc": (a, b) => (b.price ?? -1) - (a.price ?? -1),
  title: (a, b) => a.title.localeCompare(b.title),
};

export function GalleryExperience() {
  const params = useSearchParams();
  const initialRoom = params.get("room");
  const [room, setRoom] = useState(initialRoom && getCollection(initialRoom) ? initialRoom : collections[0].id);
  const [artist, setArtist] = useState(params.get("artist") ?? "");
  const [medium, setMedium] = useState("");
  const [era, setEra] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("curated");
  const [view, setView] = useState<View>("walk");
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);

  const works = useMemo(() => {
    const q = query.trim().toLowerCase();
    return artworks
      .filter((a) => room === "all" || a.collection === room)
      .filter((a) => !artist || a.artistId === artist)
      .filter((a) => !medium || a.medium === medium)
      .filter((a) => !era || a.era === era)
      .filter(
        (a) =>
          !q ||
          a.title.toLowerCase().includes(q) ||
          getArtist(a.artistId)?.name.toLowerCase().includes(q) ||
          a.medium.toLowerCase().includes(q),
      )
      .sort(sorters[sort]);
  }, [room, artist, medium, era, query, sort]);

  const roomInfo = getCollection(room);
  const wall = roomInfo?.wall ?? "#eeeae3";
  const hasFilters = Boolean(artist || medium || era || query || sort !== "curated");

  // Any change to the selection returns the visitor to the first work.
  const update = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setActive(0);
  };

  const resetFilters = () => {
    setArtist("");
    setMedium("");
    setEra("");
    setQuery("");
    setSort("curated");
    setActive(0);
  };

  // Keep the URL shareable without triggering a navigation.
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("room", room);
    if (artist) url.searchParams.set("artist", artist);
    else url.searchParams.delete("artist");
    window.history.replaceState(null, "", url);
  }, [room, artist]);

  const step = useCallback(
    (dir: 1 | -1) => setActive((i) => (works.length ? (i + dir + works.length) % works.length : 0)),
    [works.length],
  );

  // Walk with the arrow keys.
  useEffect(() => {
    if (view !== "walk" || lightbox !== null) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (["INPUT", "SELECT", "TEXTAREA"].includes(t.tagName)) return;
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "Enter" && t === document.body && works[active]) setLightbox(active);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, lightbox, step, works, active]);

  const current = works[active];
  const roomKey = `${room}|${artist}|${medium}|${era}|${query}|${sort}`;
  const tabs = [...collections.map((c) => ({ id: c.id, label: c.title, sub: c.subtitle })), { id: "all", label: "All works", sub: "Index" }];

  return (
    <>
      {/* Rooms */}
      <div className="container-page">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="tablist" aria-label="Gallery rooms">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={room === t.id}
              onClick={() => update(setRoom)(t.id)}
              className={cn(
                "shrink-0 rounded-full border px-5 py-2.5 text-left transition-all duration-500 ease-gallery",
                room === t.id ? "border-ink bg-ink text-paper" : "border-ink/10 hover:border-ink/40",
              )}
            >
              <span className={cn("block text-[10px] uppercase tracking-[0.18em]", room === t.id ? "text-paper/60" : "text-taupe")}>
                {t.sub}
              </span>
              <span className="block font-serif text-lg leading-tight">{t.label}</span>
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="mt-6 flex flex-col gap-3 border-y border-ink/10 py-4 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Search artworks</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-taupe" />
            <input
              value={query}
              onChange={(e) => update(setQuery)(e.target.value)}
              placeholder="Search title, artist or medium"
              className="h-11 w-full rounded-full border border-ink/15 bg-transparent pl-11 pr-5 text-[13px] placeholder:text-taupe focus:border-ink focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:flex">
            <FilterSelect
              label="Artist"
              value={artist}
              onChange={update(setArtist)}
              options={[{ value: "", label: "All artists" }, ...artists.map((a) => ({ value: a.id, label: a.name }))]}
            />
            <FilterSelect
              label="Medium"
              value={medium}
              onChange={update(setMedium)}
              options={[{ value: "", label: "All media" }, ...mediums.map((m) => ({ value: m, label: m }))]}
            />
            <FilterSelect
              label="Era"
              value={era}
              onChange={update(setEra)}
              options={[{ value: "", label: "All eras" }, ...eras.map((e) => ({ value: e, label: e }))]}
            />
            <FilterSelect
              label="Sort"
              value={sort === "curated" ? "" : sort}
              onChange={(v) => update(setSort)((v || "curated") as Sort)}
              options={[
                { value: "", label: "Curated order" },
                { value: "newest", label: "Newest first" },
                { value: "oldest", label: "Oldest first" },
                { value: "price-asc", label: "Price: low to high" },
                { value: "price-desc", label: "Price: high to low" },
                { value: "title", label: "Title A–Z" },
              ]}
            />
          </div>
          <div className="flex items-center gap-3">
            {hasFilters && (
              <button onClick={resetFilters} className="flex h-11 items-center gap-1.5 px-2 text-[13px] text-graphite hover:text-ink">
                <RotateCcw className="size-3.5" /> Reset
              </button>
            )}
            <div className="flex rounded-full border border-ink/15 p-1" role="group" aria-label="View mode">
              {(
                [
                  ["walk", Footprints, "Walkthrough"],
                  ["grid", LayoutGrid, "Index"],
                ] as const
              ).map(([v, Icon, label]) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  aria-pressed={view === v}
                  className={cn(
                    "flex h-9 items-center gap-1.5 rounded-full px-4 text-[12px] transition-colors",
                    view === v ? "bg-ink text-paper" : "text-graphite hover:text-ink",
                  )}
                >
                  <Icon className="size-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-4 text-xs text-taupe" aria-live="polite">
          {works.length} {works.length === 1 ? "work" : "works"} {roomInfo ? `in ${roomInfo.title}` : "across all rooms"}
        </p>
      </div>

      {/* Stage */}
      <div className="mt-6">
        {works.length === 0 ? (
          <div className="container-page">
            <EmptyState title="This room is empty">
              No works match your filters.{" "}
              <button onClick={resetFilters} className="underline underline-offset-4">
                Reset filters
              </button>{" "}
              or try another room.
            </EmptyState>
          </div>
        ) : view === "walk" ? (
          <section aria-label="Gallery walkthrough">
            <div className="relative">
              <AnimatePresence mode="wait">
                <motion.div
                  key={roomKey}
                  initial={{ opacity: 0, scale: 1.04, filter: "blur(6px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.97, filter: "blur(6px)" }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                >
                  <GalleryRoom
                    works={works}
                    wall={wall}
                    active={Math.min(active, works.length - 1)}
                    onActiveChange={setActive}
                    onOpen={(a) => setLightbox(works.indexOf(a))}
                    className="h-[68vh] min-h-[440px] max-h-[820px] w-full"
                  />
                </motion.div>
              </AnimatePresence>

              {/* Room label */}
              <div className="pointer-events-none absolute left-5 top-5 md:left-10 md:top-8">
                <p className="eyebrow">{roomInfo?.subtitle ?? "All rooms"}</p>
                <p className="display mt-2 text-3xl md:text-4xl">{roomInfo?.title ?? "The full collection"}</p>
              </div>

              {/* Walk controls */}
              <button
                onClick={() => step(-1)}
                className="absolute left-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-paper/80 shadow-sm backdrop-blur transition hover:bg-paper md:left-8"
                aria-label="Walk to previous work"
              >
                <ArrowLeft className="size-4" />
              </button>
              <button
                onClick={() => step(1)}
                className="absolute right-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-paper/80 shadow-sm backdrop-blur transition hover:bg-paper md:right-8"
                aria-label="Walk to next work"
              >
                <ArrowRight className="size-4" />
              </button>
            </div>

            {/* Placard + minimap */}
            <div className="container-page flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between">
              {current && (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.4 }}
                    className="min-w-0"
                  >
                    <p className="text-xs tabular-nums text-taupe">
                      {String(active + 1).padStart(2, "0")} / {String(works.length).padStart(2, "0")}
                    </p>
                    <p className="display mt-1 truncate text-3xl">{current.title}</p>
                    <p className="mt-1 text-sm text-graphite">
                      {getArtist(current.artistId)?.name} · {current.year} · {current.medium} ·{" "}
                      <span className={current.price ? "" : "text-taupe"}>{formatPrice(current.price)}</span>
                    </p>
                  </motion.div>
                </AnimatePresence>
              )}
              <div className="flex items-center gap-5">
                <ol className="flex items-center gap-1.5" aria-label="Works in this room">
                  {works.map((w, i) => (
                    <li key={w.id}>
                      <button
                        onClick={() => setActive(i)}
                        aria-label={`Walk to ${w.title}`}
                        aria-current={i === active ? "true" : undefined}
                        className="group grid h-6 place-items-center"
                      >
                        <span
                          className={cn(
                            "block h-[3px] rounded-full transition-all duration-500 ease-gallery",
                            i === active ? "w-8 bg-ink" : "w-3 bg-ink/20 group-hover:bg-ink/50",
                          )}
                        />
                      </button>
                    </li>
                  ))}
                </ol>
                <button
                  onClick={() => setLightbox(active)}
                  className="flex shrink-0 items-center gap-2 rounded-full bg-ink px-5 py-3 text-[13px] text-paper transition-colors hover:bg-graphite"
                >
                  <Maximize2 className="size-3.5" /> View work
                </button>
              </div>
            </div>
            <p className="container-page -mt-2 hidden text-xs text-taupe md:block">
              Tip: use ← → to walk the room, click a work to step closer, and click again to view it.
            </p>
          </section>
        ) : (
          <section aria-label="Artwork index" className="container-page">
            <motion.ul layout className="grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              <AnimatePresence mode="popLayout">
                {works.map((w, i) => (
                  <motion.li
                    key={w.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.5, delay: Math.min(i * 0.04, 0.4) }}
                  >
                    <GridTile artwork={w} onOpen={() => setLightbox(i)} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          </section>
        )}
      </div>

      <ArtworkLightbox
        works={works}
        index={lightbox}
        onClose={() => setLightbox(null)}
        onIndexChange={(i) => {
          setLightbox(i);
          setActive(i);
        }}
      />
    </>
  );
}

function GridTile({ artwork, onOpen }: { artwork: Artwork; onOpen: () => void }) {
  const artist = getArtist(artwork.artistId);
  return (
    <button onClick={onOpen} className="group block w-full text-left">
      <div className="flex aspect-[4/5] items-center justify-center bg-canvas p-[10%] transition-colors duration-700 group-hover:bg-stone">
        <div
          className="frame-light transition-transform duration-700 ease-gallery group-hover:-translate-y-1.5"
          style={{ width: artwork.aspect >= 4 / 5 ? "100%" : `${(artwork.aspect / (4 / 5)) * 100}%` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- local SVG art */}
          <img src={artwork.image} alt={artwork.title} loading="lazy" className="w-full" style={{ aspectRatio: artwork.aspect }} />
        </div>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-serif text-xl leading-tight">{artwork.title}</p>
          <p className="mt-1 text-[13px] text-graphite">
            {artist?.name}, {artwork.year}
          </p>
        </div>
        <p className={cn("shrink-0 pt-1 text-[12px]", artwork.price ? "" : "text-taupe")}>{formatPrice(artwork.price)}</p>
      </div>
    </button>
  );
}
