"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { communityExhibition, communityHref, type CommunityWork } from "@/lib/community-shared";
import type { Exhibition } from "@/components/gallery3d/exhibition";

const Gallery3D = dynamic(() => import("@/components/gallery3d/Gallery3D"), {
  ssr: false,
  loading: () => <Loading />,
});

function Loading() {
  return (
    <div className="grid h-[calc(100svh-4rem)] min-h-[480px] place-items-center bg-ink text-paper md:h-[calc(100svh-5rem)]" role="status">
      <div className="flex items-center gap-3 text-sm text-paper/80">
        <Loader2 className="size-4 animate-spin" /> Opening the Community rooms…
      </div>
    </div>
  );
}

function detectWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}
const noop = () => () => {};

/** The Community Gallery hung in the same 3D engine as the museum collection. */
export function CommunityWalk({ works, startId }: { works: CommunityWork[]; startId: number | null }) {
  const webgl = useSyncExternalStore(noop, detectWebGL, () => null);
  const [failed, setFailed] = useState(false);

  const { exhibition, startRoom, startArtwork } = useMemo(() => {
    const { collections, artworks, names } = communityExhibition(works);
    const ex: Exhibition = {
      collections,
      artworks,
      artistName: (id) => names.get(id) ?? "",
      detailHref: (id) => communityHref(Number(id.replace("community-", ""))),
    };
    const start = startId ? artworks.find((a) => a.id === `community-${startId}`) : undefined;
    return {
      exhibition: ex,
      startRoom: start ? Math.max(0, collections.findIndex((c) => c.id === start.collection)) : 0,
      startArtwork: start?.id ?? null,
    };
  }, [works, startId]);

  if (webgl === null) return <Loading />;
  if (!webgl || failed) {
    return (
      <div className="container-page py-16">
        <p className="flex items-start gap-3 border border-ink/10 bg-canvas p-4 text-sm text-graphite" role="alert">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent" />
          <span>
            The 3D rooms can&apos;t run on this device.{" "}
            <Link href="/community" className="underline underline-offset-4">
              Browse the Community Gallery instead
            </Link>
            .
          </span>
        </p>
      </div>
    );
  }
  return <Gallery3D exhibition={exhibition} startRoom={startRoom} startArtwork={startArtwork} onFallback={() => setFailed(true)} />;
}
