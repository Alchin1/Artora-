import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft, Box, Pencil } from "lucide-react";
import { DeleteArtworkButton } from "@/components/community/DeleteArtworkButton";
import { ReportButton } from "@/components/community/ReportButton";
import { StatusBadge } from "@/components/community/StatusBadge";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { ArtImage } from "@/components/ui/ArtImage";
import { ButtonLink } from "@/components/ui/Button";
import { DetailSkeleton } from "@/components/ui/DetailSkeleton";
import { formatDimensions } from "@/lib/accounts";
import { communityImageUrl } from "@/lib/community-shared";
import { communityRef } from "@/lib/favorites-shared";
import { getCurrentUser } from "@/lib/server/auth";
import { canView, getWork } from "@/lib/server/community";
import { formatDate } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/community/[id]">): Promise<Metadata> {
  const { id } = await params;
  await connection();
  const work = /^\d+$/.test(id) ? await getWork(id).catch(() => null) : null;
  if (!work || work.status !== "published") return { title: "Community artwork", robots: { index: false } };
  return { title: `${work.title} — ${work.artistName}`, description: work.description.slice(0, 160) };
}

export default function CommunityArtworkPage({ params }: PageProps<"/community/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton label="Loading artwork" />}>
      <Artwork params={params} />
    </Suspense>
  );
}

async function Artwork({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  await connection(); // request-time data: status and viewer decide visibility
  const [work, viewer] = await Promise.all([getWork(id), getCurrentUser()]);
  // Unpublished works are only visible to their owner and administrators.
  if (!work || !canView(work, viewer)) notFound();
  const isOwner = viewer?.id === work.userId;
  const aspect = work.imageWidth / work.imageHeight;

  return (
    <>
      <section className="container-page pt-24 md:pt-28">
        <Link href="/community" className="group inline-flex items-center gap-2 text-[13px] text-graphite hover:text-ink">
          <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" /> Community Gallery
        </Link>
        {work.status === "hidden" && (
          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-ink/10 bg-canvas px-4 py-3 text-sm">
            <StatusBadge status={work.status} />
            <span className="text-graphite">Several visitors reported this work, so only you can see it.</span>
          </div>
        )}
      </section>

      <section className="container-page grid gap-12 pb-24 pt-8 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <div className="flex min-h-[60vh] items-center justify-center bg-canvas px-[9%] py-[12%] lg:sticky lg:top-24">
            <div className="frame w-full" style={{ maxWidth: aspect < 1 ? `${Math.max(aspect * 100, 55)}%` : "100%" }}>
              <ArtImage
                src={communityImageUrl(work)}
                alt={`${work.title}, by ${work.artistName}`}
                blurDataURL={work.blurDataURL}
                aspect={aspect}
                unoptimized
                priority
                sizes="(min-width:1024px) 55vw, 100vw"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 lg:pt-8">
          <p className="eyebrow">Community · {work.category}</p>
          <h1 className="display mt-5 text-5xl md:text-6xl">{work.title}</h1>
          <p className="mt-4 text-lg text-graphite">
            <span className="text-ink">{work.artistName}</span>, {work.year}
          </p>

          <dl className="mt-10 divide-y divide-ink/10 border-y border-ink/10 text-sm">
            {[
              ["Year", String(work.year)],
              ["Medium", work.medium],
              ["Dimensions", formatDimensions(work.heightCm, work.widthCm)],
              ["Category", work.category],
              ["Shared by", work.submittedBy],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 py-4">
                <dt className="shrink-0 text-taupe">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            {work.status === "published" && (
              <>
                <ButtonLink href={`/community/walk?artwork=${work.id}`}>
                  <Box className="size-3.5" /> See it in 3D
                </ButtonLink>
                <FavoriteButton artRef={communityRef(work.id)} title={work.title} />
              </>
            )}
            {isOwner && (
              <>
                <ButtonLink href={`/my-artworks/${work.id}/edit`} variant="outline">
                  <Pencil className="size-3.5" /> Edit
                </ButtonLink>
                <DeleteArtworkButton id={work.id} title={work.title} redirectTo="/my-artworks" />
              </>
            )}
          </div>

          <div className="mt-14">
            <p className="eyebrow">About the work</p>
            <p className="mt-5 whitespace-pre-line font-serif text-xl leading-snug md:text-2xl">{work.description}</p>
          </div>
          {!isOwner && work.status === "published" && (
            <div className="mt-10">
              <ReportButton id={work.id} title={work.title} />
            </div>
          )}
          <p className="mt-6 text-xs text-taupe">
            Shared on {formatDate(work.createdAt)} by an Artora member, who confirmed they hold the rights to publish it.
          </p>
        </div>
      </section>
    </>
  );
}
