import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Eye, Pencil, Plus } from "lucide-react";
import { DeleteArtworkButton } from "@/components/community/DeleteArtworkButton";
import { StatusBadge } from "@/components/community/StatusBadge";
import { FormMessage } from "@/components/forms/Field";
import { ArtImage } from "@/components/ui/ArtImage";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { MAX_ARTWORKS_PER_USER } from "@/lib/accounts";
import { communityHref, communityImageUrl } from "@/lib/community-shared";
import { listForUser } from "@/lib/server/community";
import { requirePageUser } from "@/lib/server/page-auth";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "My artworks", robots: { index: false } };

type SearchParams = PageProps<"/my-artworks">["searchParams"];

export default function MyArtworksPage({ searchParams }: PageProps<"/my-artworks">) {
  return (
    <section className="container-page pb-28 pt-28 md:pt-36">
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function Dashboard({ searchParams }: { searchParams: SearchParams }) {
  const user = await requirePageUser("/my-artworks");
  const [works, query] = await Promise.all([listForUser(user.id), searchParams]);
  const counts = { published: 0, hidden: 0 };
  works.forEach((w) => counts[w.status]++);
  const notice = query.submitted
    ? "Your artwork is now published in the Community Gallery."
    : query.updated
      ? "Your changes have been saved."
      : null;

  return (
    <>
      <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Your studio</p>
          <h1 className="display mt-4 text-6xl md:text-7xl">
            My <em>artworks.</em>
          </h1>
          <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-graphite">
            Upload your work, edit it and manage what appears in the Community Gallery.
          </p>
        </div>
        <ButtonLink href="/my-artworks/new">
          <Plus className="size-4" /> Upload artwork
        </ButtonLink>
      </div>

      {notice && (
        <div className="mt-8">
          <FormMessage kind="success">{notice}</FormMessage>
        </div>
      )}

      <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ink/10 bg-ink/10 text-center">
        {(
          [
            ["Published", counts.published],
            ["Hidden after reports", counts.hidden],
          ] as const
        ).map(([label, n]) => (
          <div key={label} className="flex flex-col-reverse bg-paper px-3 py-5">
            <dt className="mt-1 text-[11px] uppercase tracking-[0.14em] text-taupe">{label}</dt>
            <dd className="display text-4xl [font-variant-numeric:lining-nums]">{n}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-taupe">
        {works.length} of {MAX_ARTWORKS_PER_USER} artworks used.
      </p>

      <div className="mt-12">
        {works.length === 0 ? (
          <EmptyState title="Your walls are empty">
            <p>Upload your first artwork and it will hang in the Community Gallery and its 3D rooms straight away.</p>
            <Link href="/my-artworks/new" className="mt-4 inline-block underline underline-offset-4">
              Upload an artwork
            </Link>
          </EmptyState>
        ) : (
          <ul className="divide-y divide-ink/10 border-y border-ink/10">
            {works.map((w) => (
              <li key={w.id} className="grid gap-5 py-6 sm:grid-cols-[120px_1fr] md:grid-cols-[140px_1fr_auto] md:items-center">
                <Link href={communityHref(w.id)} className="block w-28 bg-canvas p-2 sm:w-full" aria-label={`View ${w.title}`}>
                  <ArtImage
                    src={communityImageUrl(w, "texture")}
                    alt=""
                    blurDataURL={w.blurDataURL}
                    aspect={w.imageWidth / w.imageHeight}
                    unoptimized
                    sizes="140px"
                  />
                </Link>
                <div className="min-w-0">
                  <StatusBadge status={w.status} />
                  <p className="mt-3 font-serif text-2xl leading-tight">{w.title}</p>
                  <p className="mt-1 text-sm text-graphite">
                    {w.artistName}, {w.year} · {w.category}
                  </p>
                  <p className="mt-1 text-xs text-taupe">
                    Uploaded {formatDate(w.createdAt)}
                    {w.updatedAt !== w.createdAt && ` · updated ${formatDate(w.updatedAt)}`}
                  </p>
                  {w.status === "hidden" && (
                    <p className="mt-3 rounded-xl bg-accent/5 px-3 py-2 text-sm text-graphite">
                      Several visitors reported this work, so it is hidden from the public.{" "}
                      <Link href="/contact" className="underline underline-offset-2">
                        Contact us
                      </Link>{" "}
                      if you think this is a mistake.
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 sm:col-start-2 md:col-start-auto md:justify-end">
                  <Link href={communityHref(w.id)} className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-3.5 py-2 text-xs hover:border-ink">
                    <Eye className="size-3.5" /> View
                  </Link>
                  <Link href={`/my-artworks/${w.id}/edit`} className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-3.5 py-2 text-xs hover:border-ink">
                    <Pencil className="size-3.5" /> Edit
                  </Link>
                  <DeleteArtworkButton id={w.id} title={w.title} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="animate-pulse" role="status" aria-label="Loading your artworks">
      <div className="h-4 w-24 rounded bg-stone" />
      <div className="mt-5 h-16 w-80 max-w-full rounded bg-stone" />
      <div className="mt-12 h-24 rounded-2xl bg-canvas" />
      <div className="mt-12 space-y-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-36 rounded bg-canvas" />
        ))}
      </div>
    </div>
  );
}
