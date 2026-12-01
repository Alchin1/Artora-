import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { CommunityWalk } from "@/components/community/CommunityWalk";
import { EmptyState } from "@/components/ui/EmptyState";
import { listApproved } from "@/lib/server/community";

export const metadata: Metadata = {
  title: "Community Gallery in 3D",
  description: "Walk through rooms hung with artwork by Artora's members.",
};

export default function CommunityWalkPage({ searchParams }: PageProps<"/community/walk">) {
  return (
    <>
      <section className="container-page flex flex-col gap-4 pb-8 pt-28 md:flex-row md:items-end md:justify-between md:pt-36">
        <div>
          <Link href="/community" className="group inline-flex items-center gap-2 text-[13px] text-graphite hover:text-ink">
            <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" /> Community Gallery
          </Link>
          <h1 className="display mt-5 text-5xl md:text-7xl">
            The Community <em>rooms.</em>
          </h1>
        </div>
        <p className="max-w-sm text-xs text-taupe">WASD or arrows to walk · mouse or drag to look · click a painting to view</p>
      </section>
      <Suspense fallback={<div className="h-[calc(100svh-5rem)] min-h-[480px] animate-pulse bg-ink/90" aria-hidden />}>
        <Walk searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Walk({ searchParams }: { searchParams: PageProps<"/community/walk">["searchParams"] }) {
  await connection();
  const [works, query] = await Promise.all([listApproved(), searchParams]);
  if (works.length === 0) {
    return (
      <div className="container-page pb-28">
        <EmptyState title="The Community rooms are still empty">
          <p>Once members&apos; artworks are approved they will be hung here.</p>
        </EmptyState>
      </div>
    );
  }
  const start = typeof query.artwork === "string" && /^\d+$/.test(query.artwork) ? Number(query.artwork) : null;
  return <CommunityWalk works={works} startId={start} />;
}
