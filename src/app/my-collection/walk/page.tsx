import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PersonalWalk } from "@/components/favorites/PersonalWalk";
import { listSaved } from "@/lib/server/favorites";
import { requirePageUser } from "@/lib/server/page-auth";

export const metadata: Metadata = { title: "My Gallery in 3D", robots: { index: false } };

export default function MyGalleryPage({ searchParams }: PageProps<"/my-collection/walk">) {
  return (
    <>
      <section className="container-page flex flex-col gap-4 pb-8 pt-28 md:flex-row md:items-end md:justify-between md:pt-36">
        <div>
          <Link href="/my-collection" className="group inline-flex items-center gap-2 text-[13px] text-graphite hover:text-ink">
            <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" /> My Collection
          </Link>
          <h1 className="display mt-5 text-5xl md:text-7xl">
            Your private <em>museum.</em>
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

async function Walk({ searchParams }: { searchParams: PageProps<"/my-collection/walk">["searchParams"] }) {
  const user = await requirePageUser("/my-collection/walk");
  const [entries, query] = await Promise.all([listSaved(user.id), searchParams]);
  const start = typeof query.artwork === "string" ? query.artwork : null;
  return <PersonalWalk works={entries.map(({ artwork, artistName }) => ({ artwork, artistName }))} startId={start} />;
}
