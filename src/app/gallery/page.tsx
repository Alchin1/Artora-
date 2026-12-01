import type { Metadata } from "next";
import { Suspense } from "react";
import { GalleryExperience } from "@/components/gallery/GalleryExperience";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { Reveal } from "@/components/ui/Reveal";

export const metadata: Metadata = {
  title: "Virtual Gallery",
  description: "Walk through Artora's curated rooms and explore every work in the collection.",
};

export default function GalleryPage() {
  return (
    <>
      <section className="container-page flex flex-col gap-6 pb-10 pt-28 md:flex-row md:items-end md:justify-between md:pb-12 md:pt-36">
        <Reveal>
          <p className="eyebrow">Virtual Gallery</p>
          <h1 className="display mt-4 text-6xl md:text-8xl">
            Walk the <em>rooms.</em>
          </h1>
        </Reveal>
        <Reveal delay={0.1} className="max-w-sm">
          <p className="text-[15px] leading-relaxed text-graphite">
            Five rooms, each hung with care. Step along the wall, pause at a work, and step closer when something holds
            you.
          </p>
          <DemoNotice className="mt-4" />
        </Reveal>
      </section>

      <Suspense fallback={<GallerySkeleton />}>
        <GalleryExperience />
      </Suspense>
    </>
  );
}

function GallerySkeleton() {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="container-page flex gap-2">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-14 w-36 rounded-full bg-stone" />
        ))}
      </div>
      <div className="container-page mt-6 h-[76px] border-y border-ink/10" />
      <div className="mt-12 h-[68vh] min-h-[440px] max-h-[820px] bg-canvas" />
    </div>
  );
}
