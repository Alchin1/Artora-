import type { Metadata } from "next";
import { Suspense } from "react";
import { CollectionBrowser } from "@/components/favorites/CollectionBrowser";
import { listSaved } from "@/lib/server/favorites";
import { requirePageUser } from "@/lib/server/page-auth";

export const metadata: Metadata = { title: "My Collection", robots: { index: false } };

export default function MyCollectionPage() {
  return (
    <section className="container-page pb-28 pt-28 md:pt-36">
      <div>
        <p className="eyebrow">Your private museum</p>
        <h1 className="display mt-4 text-6xl md:text-7xl">
          My <em>Collection.</em>
        </h1>
        <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-graphite">
          The works you have saved from the museum and the Community Gallery. Only you can see this collection.
        </p>
      </div>
      <Suspense fallback={<CollectionSkeleton />}>
        <Collection />
      </Suspense>
    </section>
  );
}

async function Collection() {
  // Private: request-time, and only ever the signed-in member's own works.
  const user = await requirePageUser("/my-collection");
  const entries = await listSaved(user.id);
  return <CollectionBrowser items={entries.map((e) => e.saved)} />;
}

function CollectionSkeleton() {
  return (
    <div className="animate-pulse" role="status" aria-label="Loading your collection">
      <div className="mt-10 h-28 rounded-3xl bg-stone" />
      <div className="mt-10 h-16 rounded bg-canvas" />
      <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="aspect-[4/5] rounded bg-canvas" />
        ))}
      </div>
    </div>
  );
}
