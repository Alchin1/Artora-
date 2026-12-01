import type { Metadata } from "next";
import { Suspense } from "react";
import { ArtworkForm } from "@/components/community/ArtworkForm";
import { requirePageUser } from "@/lib/server/page-auth";

export const metadata: Metadata = { title: "Upload artwork", robots: { index: false } };

export default function NewArtworkPage() {
  return (
    <section className="container-page pb-28 pt-28 md:pt-36">
      <p className="eyebrow">Community Gallery</p>
      <h1 className="display mt-4 text-5xl md:text-7xl">
        Upload an <em>artwork.</em>
      </h1>
      <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-graphite">
        Share a work you made or have the rights to publish. It will hang in the Community Gallery and its 3D rooms as soon as it is uploaded.
      </p>
      <div className="mt-12">
        <Suspense fallback={<div className="h-[520px] animate-pulse bg-canvas" aria-hidden />}>
          <Gate />
        </Suspense>
      </div>
    </section>
  );
}

async function Gate() {
  await requirePageUser("/my-artworks/new");
  return <ArtworkForm />;
}
