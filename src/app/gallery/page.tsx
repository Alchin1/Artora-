import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { GalleryShell } from "@/components/gallery/GalleryShell";
import { Notice } from "@/components/ui/Notice";
import { Reveal } from "@/components/ui/Reveal";
import { listPublished } from "@/lib/server/community";

export const metadata: Metadata = {
  title: "Virtual Gallery",
  description: "Walk through Artora's museum rooms and the community's new work in 3D, or browse every work in the walkthrough and index.",
};

export default function GalleryPage() {
  return (
    <>
      <section className="container-page flex flex-col gap-6 pb-8 pt-28 md:flex-row md:items-end md:justify-between md:pt-36">
        <Reveal>
          <p className="eyebrow">Virtual Gallery</p>
          <h1 className="display mt-4 text-6xl md:text-8xl">
            Walk the <em>rooms.</em>
          </h1>
        </Reveal>
        <Reveal delay={0.1} className="max-w-sm">
          <p className="text-[15px] leading-relaxed text-graphite">
            Five rooms of masterpieces, followed by new work from Artora&apos;s members, each hung at true scale. Walk the halls in
            3D, or browse the walkthrough and index.
          </p>
          <Notice className="mt-4" />
        </Reveal>
      </section>

      <Suspense fallback={<GallerySkeleton />}>
        <Gallery />
      </Suspense>
    </>
  );
}

/** Published community works are read per request, so new uploads appear at once and hidden or deleted ones vanish. */
async function Gallery() {
  await connection();
  const community = await listPublished().catch((error) => {
    // The museum rooms still open if the community can't be loaded.
    console.error("Could not load community artworks for the gallery", error);
    return [];
  });
  return <GalleryShell community={community} />;
}

function GallerySkeleton() {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="container-page mb-6 h-12 w-80 rounded-full bg-stone" />
      <div className="h-[calc(100svh-5rem)] min-h-[480px] bg-ink/90" />
    </div>
  );
}
