"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { Artwork, Collection } from "@/lib/types";
import { ArtImage } from "@/components/ui/ArtImage";

interface Item {
  collection: Collection;
  cover: Artwork;
  count: number;
}

/** Editorial index of collections; hovering a row reveals its cover work. */
export function CollectionsList({ items }: { items: Item[] }) {
  const [active, setActive] = useState(0);
  const current = items[active];

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <ul className="lg:col-span-7">
        {items.map(({ collection, count }, i) => (
          <li key={collection.id} className="border-t border-ink/10 last:border-b">
            <Link
              href={`/gallery?room=${collection.id}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className="group flex items-center gap-6 py-7 md:py-9"
            >
              <span className="w-10 text-xs tabular-nums text-taupe">0{i + 1}</span>
              <span className="flex-1">
                <span
                  className={`display block text-4xl transition-all duration-700 ease-gallery md:text-5xl ${
                    active === i ? "translate-x-2 italic" : "text-graphite"
                  }`}
                >
                  {collection.title}
                </span>
                <span className="mt-2 block max-w-md text-sm text-graphite lg:hidden">{collection.description}</span>
              </span>
              <span className="hidden text-xs text-taupe sm:block">{count} works</span>
              <ArrowRight
                className={`size-5 transition-all duration-500 ease-gallery ${
                  active === i ? "translate-x-0 opacity-100" : "-translate-x-3 opacity-0"
                }`}
              />
            </Link>
          </li>
        ))}
      </ul>

      <div className="relative hidden lg:col-span-5 lg:block">
        <div className="sticky top-28 flex aspect-[4/5] items-center justify-center bg-canvas p-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.collection.id}
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -12 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
              style={{ maxWidth: current.cover.aspect >= 1 ? "100%" : `${current.cover.aspect * 100}%` }}
            >
              <div className="frame">
                <ArtImage src={current.cover.image} alt={current.cover.altText} blurDataURL={current.cover.blurDataURL} aspect={current.cover.aspect} sizes="35vw" />
              </div>
              <p className="mt-6 text-sm text-graphite">{current.collection.description}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
