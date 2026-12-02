"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import type { Artwork } from "@/lib/types";
import { getArtist, getCollection } from "@/lib/data";
import type { GalleryView } from "@/lib/gallery-catalogue";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";

interface Props {
  works: Artwork[];
  /** Where the works come from (names, rooms and links); defaults to the museum. */
  gallery?: Pick<GalleryView, "collections" | "artistName" | "detailHref">;
  index: number | null;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}

/** Full-screen artwork viewer with keyboard navigation. */
export function ArtworkLightbox({ works, gallery, index, onClose, onIndexChange }: Props) {
  const open = index !== null && works[index] !== undefined;
  const art = open ? works[index] : null;

  useEffect(() => {
    if (!open || index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onIndexChange((index + 1) % works.length);
      if (e.key === "ArrowLeft") onIndexChange((index - 1 + works.length) % works.length);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, index, works.length, onClose, onIndexChange]);

  return (
    <AnimatePresence>
      {art && index !== null && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={art.shortTitle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[60] flex flex-col bg-paper/97 backdrop-blur-md"
        >
          <div className="container-page flex h-16 shrink-0 items-center justify-between md:h-20">
            <p className="text-xs tabular-nums text-taupe">
              {String(index + 1).padStart(2, "0")} / {String(works.length).padStart(2, "0")}
            </p>
            <button
              type="button"
              onClick={onClose}
              autoFocus
              className="grid size-11 place-items-center rounded-full border border-ink/10 transition-colors hover:bg-ink hover:text-paper"
              aria-label="Close viewer"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="container-page grid min-h-0 flex-1 gap-8 overflow-y-auto pb-8 lg:grid-cols-12 lg:gap-12 lg:overflow-hidden">
            <div className="relative flex min-h-[50vh] items-center justify-center lg:col-span-8 lg:min-h-0">
              <AnimatePresence mode="wait">
                <motion.div
                  key={art.id}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="frame max-h-full"
                  style={{
                    aspectRatio: art.aspect,
                    width: `min(100%, calc((100dvh - 14rem) * ${art.aspect}))`,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- sized by its frame */}
                  <img src={art.image} alt={art.altText} className="size-full object-cover" />
                </motion.div>
              </AnimatePresence>
            </div>

            <LightboxInfo art={art} gallery={gallery} />
          </div>

          <div className="container-page flex h-20 shrink-0 items-center justify-between border-t border-ink/5">
            <NavButton dir="prev" onClick={() => onIndexChange((index - 1 + works.length) % works.length)} />
            <p className="hidden text-xs text-taupe sm:block">Use ← → to browse · Esc to close</p>
            <NavButton dir="next" onClick={() => onIndexChange((index + 1) % works.length)} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function LightboxInfo({ art, gallery }: { art: Artwork; gallery?: Props["gallery"] }) {
  // Community works have no artist page; their names come from the gallery.
  const artist = getArtist(art.artistId);
  const artistLabel = gallery?.artistName(art.artistId) || artist?.name;
  const collection = gallery?.collections.find((c) => c.id === art.collection) ?? getCollection(art.collection);
  const href = gallery?.detailHref(art.id) ?? `/artworks/${art.id}`;
  return (
    <motion.aside
      key={art.id}
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col justify-center lg:col-span-4"
    >
      <p className="eyebrow">{collection?.title}</p>
      <h2 className="display mt-4 text-4xl md:text-5xl">{art.shortTitle}</h2>
      <p className="mt-3 text-graphite">
        {artist ? (
          <Link href={`/artists/${art.artistId}`} className="link-underline">
            {artistLabel}
          </Link>
        ) : (
          artistLabel
        )}
        , {art.dateDisplay}
      </p>
      <dl className="mt-8 grid grid-cols-2 gap-y-4 border-t border-ink/10 pt-6 text-sm">
        <dt className="text-taupe">Medium</dt>
        <dd>{art.medium}</dd>
        <dt className="text-taupe">Dimensions</dt>
        <dd>{art.dimensions}</dd>
        <dt className="text-taupe">Collection</dt>
        <dd>{art.source.museum}</dd>
      </dl>
      <p className="mt-6 line-clamp-4 text-sm leading-relaxed text-graphite">{art.description}</p>
      <div className="mt-8 flex flex-wrap items-center gap-2">
        <Link
          href={href}
          className="group inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-[13px] text-paper transition-colors hover:bg-graphite"
        >
          View full details
          <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
        <FavoriteButton artRef={art.id} title={art.shortTitle} variant="compact" className="py-3.5" />
      </div>
    </motion.aside>
  );
}

function NavButton({ dir, onClick }: { dir: "prev" | "next"; onClick: () => void }) {
  const Icon = dir === "prev" ? ArrowLeft : ArrowRight;
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-3 text-sm"
      aria-label={dir === "prev" ? "Previous artwork" : "Next artwork"}
    >
      {dir === "next" && <span className="hidden sm:inline">Next</span>}
      <span className="grid size-11 place-items-center rounded-full border border-ink/10 transition-colors group-hover:bg-ink group-hover:text-paper">
        <Icon className="size-4" />
      </span>
      {dir === "prev" && <span className="hidden sm:inline">Previous</span>}
    </button>
  );
}
