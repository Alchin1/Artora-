"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, X } from "lucide-react";
import type { Artist } from "@/lib/types";
import { ArtistCard } from "./ArtistCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";

const disciplines = ["All", "Painting", "Works on paper", "Photography", "Sculpture"] as const;

export function ArtistDirectory({ artists }: { artists: Artist[] }) {
  const [query, setQuery] = useState("");
  const [discipline, setDiscipline] = useState<(typeof disciplines)[number]>("All");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return artists.filter(
      (a) =>
        (discipline === "All" || a.discipline === discipline) &&
        (!q || [a.name, a.based, a.specialty, a.shortBio].some((s) => s.toLowerCase().includes(q))),
    );
  }, [artists, query, discipline]);

  return (
    <>
      <div className="flex flex-col gap-4 border-y border-ink/10 py-4 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="group" aria-label="Filter by discipline">
          {disciplines.map((d) => (
            <button
              key={d}
              onClick={() => setDiscipline(d)}
              aria-pressed={discipline === d}
              className={cn(
                "h-10 shrink-0 rounded-full border px-5 text-[13px] transition-colors",
                discipline === d ? "border-ink bg-ink text-paper" : "border-ink/10 text-graphite hover:border-ink/40",
              )}
            >
              {d}
            </button>
          ))}
        </div>
        <label className="relative md:w-80">
          <span className="sr-only">Search artists</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-taupe" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, city or style"
            className="h-11 w-full rounded-full border border-ink/15 bg-transparent pl-11 pr-10 text-[13px] placeholder:text-taupe focus:border-ink focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full hover:bg-stone"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
        </label>
      </div>
      <p className="mt-4 text-xs text-taupe" aria-live="polite">
        {results.length} {results.length === 1 ? "artist" : "artists"}
      </p>

      <div className="mt-10">
        {results.length === 0 ? (
          <EmptyState title="No artists found">Try a different name, city or discipline.</EmptyState>
        ) : (
          <motion.ul layout className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {results.map((a, i) => (
                <motion.li
                  key={a.id}
                  layout
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.6, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                >
                  <ArtistCard artist={a} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </div>
    </>
  );
}
