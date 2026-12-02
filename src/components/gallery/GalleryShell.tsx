"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, Box, Frame, Heart, LayoutGrid, Loader2 } from "lucide-react";
import type { CommunityWork } from "@/lib/community-shared";
import { useFavorites } from "@/lib/favorites-client";
import { buildCatalogue, gallerySources, parseGallerySource, viewFor, type GallerySource } from "@/lib/gallery-catalogue";
import { cn } from "@/lib/utils";
import { GalleryExperience } from "./GalleryExperience";

// Three.js is only downloaded when the 3D view is actually shown.
const Gallery3D = dynamic(() => import("@/components/gallery3d/Gallery3D"), {
  ssr: false,
  loading: () => <StageLoading />,
});

type View = "3d" | "2d";

function detectWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}
const noopSubscribe = () => () => {};

function StageLoading() {
  return (
    <div className="grid h-[calc(100svh-4rem)] min-h-[480px] place-items-center bg-ink text-paper md:h-[calc(100svh-5rem)]" role="status">
      <div className="flex items-center gap-3 text-sm text-paper/80">
        <Loader2 className="size-4 animate-spin" /> Opening the exhibition…
      </div>
    </div>
  );
}

const setParam = (key: string, value: string | null) => {
  const url = new URL(window.location.href);
  if (value === null) url.searchParams.delete(key);
  else url.searchParams.set(key, value);
  window.history.replaceState(null, "", url);
};

/**
 * The Virtual Gallery: the museum rooms and every published community work,
 * in 3D or 2D, filtered to all works, the museum, the community or the
 * visitor's own collection.
 */
export function GalleryShell({ community }: { community: CommunityWork[] }) {
  const params = useSearchParams();
  const catalogue = useMemo(() => buildCatalogue(community), [community]);
  const favorites = useFavorites();
  const [source, setSource] = useState<GallerySource>(() => parseGallerySource(params.get("source")));
  const gallery = useMemo(() => viewFor(catalogue, source, favorites.refs), [catalogue, source, favorites.refs]);

  // Starting points from the URL apply only while their work or room is on show.
  const artworkParam = params.get("artwork");
  const artwork = artworkParam ? gallery.artworks.find((a) => a.id === artworkParam) : undefined;
  const roomParam = params.get("room");
  const firstRoom = gallery.collections[0]?.id ?? "all";
  const room = artwork?.collection ?? (roomParam === "all" || gallery.collections.some((c) => c.id === roomParam) ? roomParam! : firstRoom);
  const startRoom = Math.max(0, gallery.collections.findIndex((c) => c.id === room));

  // null on the server and during hydration; true/false once known in the browser.
  const webgl = useSyncExternalStore(noopSubscribe, detectWebGL, () => null);
  const [view, setView] = useState<View>(params.get("view") === "2d" ? "2d" : "3d");
  const [failure, setFailure] = useState<string | null>(null);

  const choose = (v: View) => {
    setView(v);
    setParam("view", v);
  };
  const chooseSource = (s: GallerySource) => {
    setSource(s);
    setParam("source", s === "all" ? null : s);
    setParam("room", null);
    setParam("artwork", null);
  };

  // The 3D rooms are rebuilt whenever the set of works on show changes.
  const signature = `${source}:${gallery.artworks.map((a) => a.id).join("|")}`;
  const empty = gallery.artworks.length === 0;
  const show3D = view === "3d" && webgl === true && !failure && !empty;

  return (
    <>
      <div className="container-page mb-6 flex flex-col gap-4">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="group" aria-label="Show">
          {gallerySources.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => chooseSource(s.id)}
              aria-pressed={source === s.id}
              className={cn(
                "flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-5 text-[13px] transition-colors",
                source === s.id ? "border-ink bg-ink text-paper" : "border-ink/10 text-graphite hover:border-ink/40",
              )}
            >
              {s.id === "mine" && <Heart className={cn("size-3.5", source === s.id && "fill-current")} strokeWidth={1.6} />}
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex rounded-full border border-ink/15 p-1" role="tablist" aria-label="Gallery view">
            {(
              [
                ["3d", Box, "3D exhibition"],
                ["2d", LayoutGrid, "Walkthrough & index"],
              ] as const
            ).map(([v, Icon, label]) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => choose(v)}
                className={cn(
                  "flex h-10 items-center gap-2 rounded-full px-5 text-[13px] transition-colors",
                  view === v ? "bg-ink text-paper" : "text-graphite hover:text-ink",
                )}
              >
                <Icon className="size-3.5" /> {label}
              </button>
            ))}
          </div>
          {view === "3d" && !empty && (
            <p className="text-xs text-taupe">WASD or arrows to walk · mouse or drag to look · click a painting to view</p>
          )}
        </div>
        {source === "mine" && !!gallery.hiddenCount && (
          <p className="text-xs text-taupe">
            Showing your {gallery.artworks.length} most recently saved works; all {gallery.artworks.length + gallery.hiddenCount} are in{" "}
            <Link href="/my-collection" className="underline underline-offset-2">
              My Collection
            </Link>
            .
          </p>
        )}
      </div>

      {empty ? (
        <EmptySource source={source} status={favorites.status} />
      ) : (
        <>
          {view === "3d" && (webgl === false || failure) && (
            <div className="container-page mb-6">
              <p className="flex items-start gap-3 border border-ink/10 bg-canvas p-4 text-sm text-graphite" role="alert">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent" />
                {webgl === false
                  ? "Your browser or device doesn't support WebGL, so we're showing the 2D gallery instead."
                  : "The 3D exhibition couldn't start on this device, so we're showing the 2D gallery instead."}
              </p>
            </div>
          )}

          {view === "3d" && webgl === null && <StageLoading />}
          {show3D && (
            <Gallery3D
              key={signature}
              exhibition={source === "museum" ? undefined : gallery}
              startRoom={startRoom}
              startArtwork={artwork?.id ?? null}
              onFallback={(reason) => setFailure(reason)}
            />
          )}
          {(view === "2d" || webgl === false || failure) && (
            <GalleryExperience
              key={signature}
              gallery={gallery}
              initialRoom={room}
              initialArtist={params.get("artist") ?? ""}
              initialArtwork={artwork?.id ?? null}
            />
          )}
        </>
      )}
    </>
  );
}

function EmptySource({ source, status }: { source: GallerySource; status: ReturnType<typeof useFavorites>["status"] }) {
  const box = "flex flex-col items-center justify-center border border-dashed border-ink/15 px-6 py-24 text-center";
  if (source === "mine" && status === "loading") {
    return (
      <div className="container-page">
        <div className={box} role="status">
          <Loader2 className="size-5 animate-spin text-taupe" />
        </div>
      </div>
    );
  }
  const [title, body, link] =
    source === "mine"
      ? status === "anonymous"
        ? ["Your own rooms await.", "Sign in to walk through the works you have saved with the heart.", { href: "/sign-in?next=%2Fgallery%3Fsource%3Dmine", label: "Sign in" }]
        : ["Nothing saved yet.", "Tap the heart on any artwork and it will be hung here, in rooms of your own.", { href: "/my-collection", label: "Go to My Collection" }]
      : ["The Community rooms are still empty.", "As soon as members share their artwork it will be hung here.", { href: "/community", label: "Visit the Community Gallery" }];
  return (
    <div className="container-page">
      <div className={box}>
        {source === "mine" ? <Heart className="size-7 text-accent" strokeWidth={1.2} /> : <Frame className="size-8 text-taupe" strokeWidth={1} />}
        <p className="display mt-6 text-3xl">{title}</p>
        <p className="mt-3 max-w-sm text-sm text-graphite">{body}</p>
        <Link href={link.href} className="mt-6 text-sm underline underline-offset-4">
          {link.label}
        </Link>
      </div>
    </div>
  );
}
