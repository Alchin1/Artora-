import type { Metadata } from "next";
import { Suspense } from "react";
import { GalleryShell } from "@/components/gallery/GalleryShell";
import { Notice } from "@/components/ui/Notice";
import { Reveal } from "@/components/ui/Reveal";

export const metadata: Metadata = {
  title: "Virtual Gallery",
  description: "Walk through Artora's five rooms in 3D, or browse every work in the walkthrough and index.",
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
            Five rooms, twenty-five masterpieces, each hung at true scale. Walk the halls in 3D, or browse the walkthrough and
            index.
          </p>
          <Notice className="mt-4" />
        </Reveal>
      </section>

      <Suspense fallback={<GallerySkeleton />}>
        <GalleryShell />
      </Suspense>
    </>
  );
}

function GallerySkeleton() {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="container-page mb-6 h-12 w-80 rounded-full bg-stone" />
      <div className="h-[calc(100svh-5rem)] min-h-[480px] bg-ink/90" />
    </div>
  );
}
