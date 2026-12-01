"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Box, Heart, Search, X } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { ArtImage } from "@/components/ui/ArtImage";
import { FilterSelect } from "@/components/gallery/FilterSelect";
import { FavoriteButton } from "./FavoriteButton";
import { toggleFavorite, useFavorites } from "@/lib/favorites-client";
import { queryCollection, sortOptions, type CollectionQuery, type CollectionSort, type SavedArtwork } from "@/lib/favorites-shared";

const PAGE = 48;

/** The My Collection page body: live count, search, filters, sorting and removal. */
export function CollectionBrowser({ items }: { items: SavedArtwork[] }) {
  const favorites = useFavorites();
  // Removing a work (here or in another tab) takes it off the page at once.
  const live = useMemo(
    () => (favorites.status === "ready" ? items.filter((a) => favorites.refs.has(a.ref)) : items),
    [items, favorites],
  );
  const [query, setQuery] = useState<CollectionQuery>({ q: "", source: "", category: "", sort: "recent" });
  const [limit, setLimit] = useState(PAGE);
  const [removed, setRemoved] = useState<SavedArtwork | null>(null);

  const categories = useMemo(() => Array.from(new Set(items.map((a) => a.category))).sort(), [items]);
  const shown = useMemo(() => queryCollection(live, query), [live, query]);
  const filtered = query.q !== "" || query.source !== "" || query.category !== "";
  const counts = { museum: live.filter((a) => a.source === "museum").length, community: live.filter((a) => a.source === "community").length };

  async function remove(a: SavedArtwork) {
    const result = await toggleFavorite(a.ref);
    if (result.ok) setRemoved(a);
  }
  async function undo() {
    if (!removed) return;
    const a = removed;
    setRemoved(null);
    if (!favorites.refs.has(a.ref)) await toggleFavorite(a.ref);
  }

  if (live.length === 0) return <EmptyCollection />;

  return (
    <>
      <div className="mt-10 flex flex-col gap-6 rounded-3xl bg-ink p-6 text-paper sm:flex-row sm:items-center sm:justify-between md:p-8">
        <dl className="flex gap-7 sm:gap-10">
          {(
            [
              ["Saved works", live.length],
              ["Museum", counts.museum],
              ["Community", counts.community],
            ] as const
          ).map(([label, n]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="mt-1 whitespace-nowrap text-[11px] uppercase tracking-[0.14em] text-paper/60">{label}</dt>
              <dd className="display text-4xl [font-variant-numeric:lining-nums]">{n}</dd>
            </div>
          ))}
        </dl>
        <ButtonLink href="/my-collection/walk" variant="light" arrow className="self-start sm:self-auto">
          <Box className="size-4" /> Enter My Gallery
        </ButtonLink>
      </div>

      <div className="mt-10 flex flex-col gap-3 border-y border-ink/10 py-4 lg:flex-row lg:items-center">
        <label className="relative lg:w-80">
          <span className="sr-only">Search My Collection</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-taupe" />
          <input
            type="search"
            value={query.q}
            onChange={(e) => setQuery((q) => ({ ...q, q: e.target.value }))}
            placeholder="Search title, artist or medium"
            className="h-11 w-full rounded-full border border-ink/15 bg-transparent pl-11 pr-5 text-[13px] placeholder:text-taupe focus:border-ink focus:outline-none"
          />
        </label>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:ml-auto lg:flex">
          <FilterSelect
            label="Source"
            value={query.source}
            onChange={(v) => setQuery((q) => ({ ...q, source: v as CollectionQuery["source"] }))}
            options={[
              { value: "", label: "All sources" },
              { value: "museum", label: "Museum collection" },
              { value: "community", label: "Community Gallery" },
            ]}
            className="lg:w-48"
          />
          <FilterSelect
            label="Type"
            value={query.category}
            onChange={(v) => setQuery((q) => ({ ...q, category: v }))}
            options={[{ value: "", label: "All types" }, ...categories.map((c) => ({ value: c, label: c }))]}
            className="lg:w-40"
          />
          <FilterSelect
            label="Sort by"
            value={query.sort === "recent" ? "" : query.sort}
            onChange={(v) => setQuery((q) => ({ ...q, sort: (v || "recent") as CollectionSort }))}
            options={sortOptions.map((o) => ({ value: o.value === "recent" ? "" : o.value, label: o.label }))}
            className="col-span-2 sm:col-span-1 lg:w-44"
          />
        </div>
      </div>

      <div className="mt-4 flex min-h-8 flex-wrap items-center justify-between gap-3 text-xs text-taupe" aria-live="polite">
        <p>
          {shown.length} {shown.length === 1 ? "work" : "works"}
          {filtered && ` of ${live.length}`}
        </p>
        {removed && (
          <p className="flex items-center gap-3 rounded-full bg-canvas py-1.5 pl-4 pr-1.5 text-graphite">
            <span>
              Removed <span className="italic">{removed.title}</span>
            </span>
            <button type="button" onClick={undo} className="rounded-full bg-ink px-3 py-1 text-paper">
              Undo
            </button>
            <button type="button" onClick={() => setRemoved(null)} className="grid size-6 place-items-center rounded-full hover:bg-stone" aria-label="Dismiss">
              <X className="size-3" />
            </button>
          </p>
        )}
      </div>

      <div className="mt-10">
        {shown.length === 0 ? (
          <div className="flex flex-col items-center border border-dashed border-ink/15 px-6 py-20 text-center">
            <p className="display text-3xl">No saved works match.</p>
            <button
              type="button"
              onClick={() => setQuery((q) => ({ ...q, q: "", source: "", category: "" }))}
              className="mt-4 text-sm text-graphite underline underline-offset-4 hover:text-ink"
            >
              Clear search and filters
            </button>
          </div>
        ) : (
          <motion.ul layout className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {shown.slice(0, limit).map((a) => (
                <motion.li key={a.ref} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.4 }}>
                  <SavedCard artwork={a} onRemove={() => remove(a)} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
        {shown.length > limit && (
          <div className="mt-16 flex justify-center">
            <button
              type="button"
              onClick={() => setLimit((l) => l + PAGE)}
              className="rounded-full border border-ink/20 px-6 py-3.5 text-[13px] transition-colors hover:border-ink hover:bg-ink hover:text-paper"
            >
              Show more ({shown.length - limit} remaining)
            </button>
          </div>
        )}
      </div>
    </>
  );
}

function SavedCard({ artwork: a, onRemove }: { artwork: SavedArtwork; onRemove: () => void }) {
  return (
    <div className="group/card relative">
      <Link href={a.href} className="group block">
        <div className="flex aspect-[4/5] items-center justify-center overflow-hidden bg-canvas p-[10%] transition-colors duration-700 group-hover:bg-stone">
          <div
            className="frame-light w-full transition-transform duration-700 ease-gallery group-hover:-translate-y-1.5 group-hover:scale-[1.015]"
            style={{ maxWidth: a.aspect >= 4 / 5 ? "100%" : `${(a.aspect / (4 / 5)) * 100}%` }}
          >
            <ArtImage
              src={a.image}
              alt={`${a.title}, by ${a.artistName}`}
              blurDataURL={a.blurDataURL}
              aspect={a.aspect}
              unoptimized={a.unoptimized}
              sizes="(min-width: 1280px) 22vw, (min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
            />
          </div>
        </div>
        <div className="mt-4 min-w-0">
          <p className="text-[11px] uppercase tracking-[0.14em] text-taupe">
            {a.source === "museum" ? "Museum" : "Community"} · {a.category}
          </p>
          <h3 className="mt-2 line-clamp-2 font-serif text-xl leading-tight">{a.title}</h3>
          <p className="mt-1 text-[13px] text-graphite">
            {a.artistName}, {a.dateDisplay}
          </p>
        </div>
      </Link>
      <FavoriteButton artRef={a.ref} title={a.title} variant="overlay" className="absolute right-3 top-3 z-10" />
      <button type="button" onClick={onRemove} className="mt-3 inline-flex items-center gap-1.5 text-xs text-taupe underline-offset-4 hover:text-accent hover:underline">
        <X className="size-3" /> Remove from collection
      </button>
    </div>
  );
}

function EmptyCollection() {
  return (
    <div className="mt-12 flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-ink/10 bg-canvas px-6 py-24 text-center">
      <div className="relative">
        <div className="frame-light grid h-28 w-24 place-items-center bg-paper">
          <Heart className="size-6 text-accent" strokeWidth={1.2} />
        </div>
      </div>
      <p className="display mt-8 text-4xl md:text-5xl">
        Your walls are <em>waiting.</em>
      </p>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-graphite">
        Tap the heart on any artwork — from the museum collection or the Community Gallery — and it will be hung here, in a private museum only you can visit.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/gallery" arrow>
          Explore the gallery
        </ButtonLink>
        <ButtonLink href="/community" variant="outline">
          Visit the Community Gallery
        </ButtonLink>
      </div>
    </div>
  );
}
