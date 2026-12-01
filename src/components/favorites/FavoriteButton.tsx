"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";
import { toggleFavorite, useFavorites } from "@/lib/favorites-client";
import { cn } from "@/lib/utils";

interface Props {
  /** The gallery id of the work: a museum slug or "community-<id>". */
  artRef: string;
  title: string;
  /**
   * "overlay" — round icon on a card's image;
   * "button" — full pill for detail pages;
   * "compact" — small pill for the 3D and lightbox panels.
   */
  variant?: "overlay" | "button" | "compact";
  className?: string;
}

/** Saves a work to (or removes it from) the member's My Collection. */
export function FavoriteButton({ artRef, title, variant = "button", className }: Props) {
  const favorites = useFavorites();
  const saved = favorites.refs.has(artRef);
  const [busy, setBusy] = useState(false);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const reduced = useReducedMotion();
  const open = (p: NonNullable<typeof prompt>) => setPrompt(p);

  async function onClick(e: React.MouseEvent) {
    // Cards wrap their image in a link; the heart must not follow it.
    e.preventDefault();
    e.stopPropagation();
    if (favorites.status === "anonymous") return open({ kind: "sign-in" });
    if (favorites.status === "loading" || busy) return;
    setBusy(true);
    const result = await toggleFavorite(artRef);
    setBusy(false);
    if (!result.ok) open(result.signIn ? { kind: "sign-in" } : { kind: "error", message: result.message });
  }

  const label = saved ? `Remove “${title}” from My Collection` : `Save “${title}” to My Collection`;
  const icon = (
    <motion.span
      key={saved ? "saved" : "unsaved"}
      initial={reduced || !saved ? false : { scale: 0.6 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 15 }}
      className="grid place-items-center"
    >
      <Heart className={cn(variant === "overlay" ? "size-[18px]" : "size-3.5", saved && "fill-accent text-accent")} strokeWidth={1.6} />
    </motion.span>
  );

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={saved}
        aria-label={variant === "overlay" ? label : undefined}
        title={variant === "overlay" ? label : undefined}
        aria-busy={busy || undefined}
        className={cn(
          variant === "overlay" &&
            cn(
              "grid size-10 place-items-center rounded-full bg-paper/90 text-ink shadow-sm backdrop-blur transition-[opacity,background-color,transform] duration-300 hover:scale-105 hover:bg-paper focus-visible:opacity-100",
              saved ? "opacity-100" : "opacity-0 group-hover/card:opacity-100 [@media(pointer:coarse)]:opacity-100",
            ),
          variant === "button" &&
            cn(
              "group inline-flex items-center justify-center gap-2 rounded-full border px-6 py-3.5 text-[13px] tracking-wide transition-all duration-500 ease-gallery",
              saved ? "border-ink/20 bg-canvas text-ink hover:border-ink" : "border-ink/20 text-ink hover:border-ink hover:bg-ink hover:text-paper",
            ),
          variant === "compact" &&
            "inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-4 py-2.5 text-[12px] transition-colors hover:border-ink",
          className,
        )}
      >
        {icon}
        {variant !== "overlay" && <span>{saved ? (variant === "button" ? "Saved to My Collection" : "Saved") : variant === "button" ? "Save to My Collection" : "Save"}</span>}
      </button>
      {/* Mounted only while open, so long grids don't carry a dialog per card. */}
      {prompt && <FavoriteDialog prompt={prompt} title={title} onClose={() => setPrompt(null)} />}
    </>
  );
}

type Prompt = { kind: "sign-in" } | { kind: "error"; message: string };

function FavoriteDialog({ prompt, title, onClose }: { prompt: Prompt; title: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    // A modal <dialog> sits in the top layer, so it also shows over a fullscreen 3D gallery.
    const dialog = ref.current;
    dialog?.showModal();
    // Close it when the page is navigated away from (Next.js keeps hidden pages mounted),
    // otherwise the modal would leave the next page inert.
    return () => dialog?.close();
  }, []);
  const pathname = usePathname();
  const next = encodeURIComponent(pathname || "/");
  const close = (e: React.MouseEvent) => (e.currentTarget.closest("dialog") as HTMLDialogElement | null)?.close();
  return (
    <dialog
      ref={ref}
      // The close event is queued; ignore one from a close that was followed by a re-open.
      onClose={(e) => !e.currentTarget.open && onClose()}
      aria-label={prompt.kind === "error" ? "Could not update My Collection" : "Sign in to save artworks"}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto w-[min(92vw,26rem)] rounded-2xl bg-paper p-0 text-left text-ink shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-sm"
    >
      {prompt.kind === "error" ? (
        <div className="p-6">
          <p className="display text-3xl">Something went wrong.</p>
          <p className="mt-2 text-sm leading-relaxed text-graphite">{prompt.message}</p>
          <div className="mt-6 flex justify-end">
            <button type="button" onClick={close} className="rounded-full bg-ink px-5 py-2.5 text-[13px] text-paper" autoFocus>
              Close
            </button>
          </div>
        </div>
      ) : (
        <div className="p-6">
          <span className="grid size-11 place-items-center rounded-full bg-canvas text-accent">
            <Heart className="size-4.5 fill-accent" strokeWidth={1.6} />
          </span>
          <p className="display mt-5 text-3xl">Begin your own collection.</p>
          <p className="mt-2 text-sm leading-relaxed text-graphite">
            Sign in to save <span className="italic">{title}</span> to My Collection — a private gallery of the works you love, ready to walk through in 3D.
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={close} className="rounded-full px-4 py-2.5 text-[13px] text-graphite hover:text-ink">
              Not now
            </button>
            <Link href={`/sign-up?next=${next}`} onClick={close} className="rounded-full border border-ink/20 px-5 py-2.5 text-[13px] hover:border-ink">
              Create account
            </Link>
            <Link href={`/sign-in?next=${next}`} onClick={close} className="rounded-full bg-ink px-5 py-2.5 text-[13px] text-paper hover:bg-graphite" autoFocus>
              Sign in
            </Link>
          </div>
        </div>
      )}
    </dialog>
  );
}
