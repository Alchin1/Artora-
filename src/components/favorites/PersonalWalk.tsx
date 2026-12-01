"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Heart } from "lucide-react";
import type { Exhibition } from "@/components/gallery3d/exhibition";
import { ExhibitionWalk } from "@/components/gallery3d/ExhibitionWalk";
import { useFavorites } from "@/lib/favorites-client";
import { personalExhibition } from "@/lib/favorites-shared";
import type { Artwork } from "@/lib/types";

export interface PersonalWork {
  artwork: Artwork;
  artistName: string;
}

const detailHref = (id: string) => (id.startsWith("community-") ? `/community/${id.slice("community-".length)}` : `/artworks/${id}`);

function build(works: PersonalWork[]) {
  const { collections, artworks, hiddenCount } = personalExhibition(works.map((w) => w.artwork));
  const names = new Map(works.map((w) => [w.artwork.artistId, w.artistName]));
  const exhibition: Exhibition = { collections, artworks, artistName: (id) => names.get(id) ?? "", detailHref };
  return { exhibition, hiddenCount, signature: artworks.map((a) => a.id).join("|") };
}

const roomOf = (ex: Exhibition, id: string | null) => {
  const art = id ? ex.artworks.find((a) => a.id === id) : undefined;
  return art ? Math.max(0, ex.collections.findIndex((c) => c.id === art.collection)) : -1;
};

/**
 * The member's saved works hung as a private exhibition in the shared 3D
 * engine. Saving or removing a work — on this page, in another page or in
 * another tab — re-hangs the rooms.
 */
export function PersonalWalk({ works, startId }: { works: PersonalWork[]; startId: string | null }) {
  const router = useRouter();
  const favorites = useFavorites();
  const live = useMemo(
    () => (favorites.status === "ready" ? works.filter((w) => favorites.refs.has(w.artwork.id)) : works),
    [works, favorites],
  );
  const { exhibition, hiddenCount, signature } = useMemo(() => build(live), [live]);

  // Works saved after the page loaded aren't in `works` yet: fetch them from the server.
  const known = useMemo(() => new Set(works.map((w) => w.artwork.id)), [works]);
  const [baseline, setBaseline] = useState<ReadonlySet<string> | null>(null);
  if (favorites.status === "ready" && baseline === null) setBaseline(favorites.refs);
  const added = favorites.status === "ready" && baseline !== null && [...favorites.refs].some((r) => !baseline.has(r) && !known.has(r));
  useEffect(() => {
    if (added) router.refresh();
  }, [added, router]);

  // Re-hang when the collection changes, reopening near where the change happened.
  const [view, setView] = useState(() => {
    const room = roomOf(exhibition, startId);
    return { signature, exhibition, startRoom: Math.max(0, room), startArtwork: room >= 0 ? startId : null };
  });
  if (view.signature !== signature) {
    const changed = view.exhibition.artworks.find((a) => !exhibition.artworks.some((b) => b.id === a.id));
    const near = changed ? roomOf(view.exhibition, changed.id) : 0;
    setView({ signature, exhibition, startRoom: Math.min(Math.max(0, near), Math.max(0, exhibition.collections.length - 1)), startArtwork: null });
  }

  if (exhibition.artworks.length === 0) {
    return (
      <div className="container-page pb-28">
        <div className="flex flex-col items-center justify-center rounded-3xl border border-ink/10 bg-canvas px-6 py-24 text-center">
          <Heart className="size-7 text-accent" strokeWidth={1.2} />
          <p className="display mt-6 text-4xl">Your gallery is empty.</p>
          <p className="mt-3 max-w-sm text-sm text-graphite">Save artworks with the heart and they will be hung here, in rooms of your own.</p>
          <Link href="/my-collection" className="mt-6 text-sm underline underline-offset-4">
            Back to My Collection
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      {hiddenCount > 0 && (
        <p className="container-page pb-4 text-xs text-taupe">
          Your gallery hangs your {exhibition.artworks.length} most recently saved works; {hiddenCount} more are in{" "}
          <Link href="/my-collection" className="underline underline-offset-2">
            My Collection
          </Link>
          .
        </p>
      )}
      <ExhibitionWalk
        key={view.signature}
        exhibition={view.exhibition}
        startRoom={view.startRoom}
        startArtwork={view.startArtwork}
        loadingLabel="Opening your gallery…"
        fallback={{ href: "/my-collection", label: "Browse My Collection instead" }}
      />
    </>
  );
}
