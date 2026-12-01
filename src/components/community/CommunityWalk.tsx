"use client";

import { useMemo } from "react";
import { communityExhibition, communityHref, type CommunityWork } from "@/lib/community-shared";
import type { Exhibition } from "@/components/gallery3d/exhibition";
import { ExhibitionWalk } from "@/components/gallery3d/ExhibitionWalk";

/** The Community Gallery hung in the same 3D engine as the museum collection. */
export function CommunityWalk({ works, startId }: { works: CommunityWork[]; startId: number | null }) {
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

  return (
    <ExhibitionWalk
      exhibition={exhibition}
      startRoom={startRoom}
      startArtwork={startArtwork}
      loadingLabel="Opening the Community rooms…"
      fallback={{ href: "/community", label: "Browse the Community Gallery instead" }}
    />
  );
}
