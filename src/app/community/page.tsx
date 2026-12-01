import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Box, Plus } from "lucide-react";
import { CommunityGrid } from "@/components/community/CommunityGrid";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHero } from "@/components/ui/PageHero";
import { listPublished } from "@/lib/server/community";

export const metadata: Metadata = {
  title: "Community Gallery",
  description: "Discover artwork shared by Artora's members, hung in its own 3D rooms.",
};

export default function CommunityPage() {
  return (
    <>
      <PageHero
        eyebrow="Community Gallery"
        title={
          <>
            New work, <em>by our members.</em>
          </>
        }
        intro="Paintings, drawings, prints and photographs shared by the Artora community. Every work is hung here and in the Community's own 3D rooms. See something that shouldn't be here? Report it from the artwork's page."
      >
        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/community/walk">
            <Box className="size-4" /> Walk the Community rooms in 3D
          </ButtonLink>
          <ButtonLink href="/my-artworks/new" variant="outline">
            <Plus className="size-4" /> Share your work
          </ButtonLink>
        </div>
      </PageHero>
      <section className="container-page pb-28">
        <Suspense fallback={<GridSkeleton />}>
          <Published />
        </Suspense>
      </section>
    </>
  );
}

async function Published() {
  await connection();
  const works = await listPublished();
  if (works.length === 0) {
    return (
      <EmptyState title="The first walls are waiting">
        <p>No community works have been published yet. Be among the first to share yours.</p>
      </EmptyState>
    );
  }
  return <CommunityGrid works={works} />;
}

function GridSkeleton() {
  return (
    <div className="animate-pulse" role="status" aria-label="Loading community artworks">
      <div className="h-[76px] border-y border-ink/10" />
      <div className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i}>
            <div className="aspect-[4/5] bg-canvas" />
            <div className="mt-4 h-5 w-2/3 rounded bg-stone" />
          </div>
        ))}
      </div>
    </div>
  );
}
