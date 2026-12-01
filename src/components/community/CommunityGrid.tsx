"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search } from "lucide-react";
import type { CommunityWork } from "@/lib/community-shared";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import { CommunityCard } from "./CommunityCard";

/** Filterable grid of published community works. */
export function CommunityGrid({ works }: { works: CommunityWork[] }) {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const categories = useMemo(() => ["All", ...Array.from(new Set(works.map((w) => w.category))).sort()], [works]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return works.filter(
      (w) =>
        (category === "All" || w.category === category) &&
        (!q || [w.title, w.artistName, w.medium].some((s) => s.toLowerCase().includes(q))),
    );
  }, [works, category, query]);

  return (
    <>
      <div className="flex flex-col gap-4 border-y border-ink/10 py-4 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="group" aria-label="Filter by category">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={cn(
                "h-10 shrink-0 rounded-full border px-5 text-[13px] transition-colors",
                category === c ? "border-ink bg-ink text-paper" : "border-ink/10 text-graphite hover:border-ink/40",
              )}
            >
              {c}
            </button>
          ))}
        </div>
        <label className="relative md:w-80">
          <span className="sr-only">Search community artworks</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-taupe" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, artist or medium"
            className="h-11 w-full rounded-full border border-ink/15 bg-transparent pl-11 pr-5 text-[13px] placeholder:text-taupe focus:border-ink focus:outline-none"
          />
        </label>
      </div>
      <p className="mt-4 text-xs text-taupe" aria-live="polite">
        {shown.length} {shown.length === 1 ? "work" : "works"}
      </p>
      <div className="mt-10">
        {shown.length === 0 ? (
          <EmptyState title="Nothing here yet">Try another category or search term.</EmptyState>
        ) : (
          <motion.ul layout className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {shown.map((w, i) => (
                <motion.li
                  key={w.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.5, delay: Math.min(i * 0.04, 0.4) }}
                >
                  <CommunityCard work={w} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </div>
    </>
  );
}
