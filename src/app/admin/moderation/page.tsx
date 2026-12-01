import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeleteArtworkButton } from "@/components/community/DeleteArtworkButton";
import { ReviewActions } from "@/components/community/ReviewActions";
import { StatusBadge } from "@/components/community/StatusBadge";
import { ArtImage } from "@/components/ui/ArtImage";
import { EmptyState } from "@/components/ui/EmptyState";
import type { ArtworkStatus } from "@/lib/accounts";
import { formatDimensions } from "@/lib/accounts";
import { communityHref, communityImageUrl } from "@/lib/community-shared";
import { countByStatus, listForReview } from "@/lib/server/community";
import { requirePageAdmin } from "@/lib/server/page-auth";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Moderation", robots: { index: false } };

const tabs: { status: ArtworkStatus; label: string }[] = [
  { status: "pending", label: "Awaiting review" },
  { status: "approved", label: "Published" },
  { status: "rejected", label: "Not approved" },
];

export default function ModerationPage({ searchParams }: PageProps<"/admin/moderation">) {
  return (
    <section className="container-page pb-28 pt-28 md:pt-36">
      <p className="eyebrow">Administration</p>
      <h1 className="display mt-4 text-6xl md:text-7xl">
        Community <em>moderation.</em>
      </h1>
      <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-graphite">
        Nothing appears in the Community Gallery until it is approved here. Check that each image is appropriate and plausibly the member&apos;s to share.
      </p>
      <Suspense fallback={<div className="mt-12 h-96 animate-pulse rounded-2xl bg-canvas" role="status" aria-label="Loading submissions" />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function Queue({ searchParams }: { searchParams: PageProps<"/admin/moderation">["searchParams"] }) {
  await requirePageAdmin("/admin/moderation");
  const query = await searchParams;
  const status = tabs.some((t) => t.status === query.status) ? (query.status as ArtworkStatus) : "pending";
  const [works, counts] = await Promise.all([listForReview(status), countByStatus()]);

  return (
    <>
      <nav className="mt-12 flex flex-wrap gap-2" aria-label="Submission status">
        {tabs.map((t) => (
          <Link
            key={t.status}
            href={`/admin/moderation?status=${t.status}`}
            aria-current={t.status === status ? "page" : undefined}
            className={cn(
              "rounded-full border px-5 py-2.5 text-[13px] transition-colors",
              t.status === status ? "border-ink bg-ink text-paper" : "border-ink/10 text-graphite hover:border-ink/40",
            )}
          >
            {t.label} <span className="ml-1 tabular-nums opacity-70">{counts[t.status]}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-10">
        {works.length === 0 ? (
          <EmptyState title={status === "pending" ? "All caught up" : "Nothing here"}>
            {status === "pending" ? "There are no submissions waiting for review." : "No artworks have this status."}
          </EmptyState>
        ) : (
          <ul className="space-y-6">
            {works.map((w) => (
              <li key={w.id} className="grid gap-6 rounded-2xl border border-ink/10 p-5 md:grid-cols-[220px_1fr]">
                <Link href={communityHref(w.id)} className="block bg-canvas p-3">
                  <ArtImage src={communityImageUrl(w)} alt={`${w.title}, by ${w.artistName}`} blurDataURL={w.blurDataURL} aspect={w.imageWidth / w.imageHeight} unoptimized sizes="220px" />
                </Link>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <StatusBadge status={w.status} />
                    <span className="text-xs text-taupe">
                      Submitted {formatDate(w.createdAt)} by {w.submittedBy}
                    </span>
                  </div>
                  <p className="mt-3 font-serif text-2xl leading-tight">{w.title}</p>
                  <p className="mt-1 text-sm text-graphite">
                    {w.artistName}, {w.year} · {w.medium} · {formatDimensions(w.heightCm, w.widthCm)} · {w.category}
                  </p>
                  <p className="mt-3 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-graphite">{w.description}</p>
                  {w.reviewNote && <p className="mt-2 text-xs text-taupe">Note sent: {w.reviewNote}</p>}
                  <div className="mt-5 flex flex-wrap items-start gap-3">
                    <ReviewActions id={w.id} status={w.status} />
                    <DeleteArtworkButton id={w.id} title={w.title} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
