import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { ArtworkForm } from "@/components/community/ArtworkForm";
import { StatusBadge } from "@/components/community/StatusBadge";
import { getWork } from "@/lib/server/community";
import { requirePageUser } from "@/lib/server/page-auth";

export const metadata: Metadata = { title: "Edit artwork", robots: { index: false } };

export default function EditArtworkPage({ params }: PageProps<"/my-artworks/[id]/edit">) {
  return (
    <section className="container-page pb-28 pt-24 md:pt-28">
      <Link href="/my-artworks" className="group inline-flex items-center gap-2 text-[13px] text-graphite hover:text-ink">
        <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" /> My artworks
      </Link>
      <Suspense fallback={<div className="mt-10 h-[520px] animate-pulse bg-canvas" aria-hidden />}>
        <Editor params={params} />
      </Suspense>
    </section>
  );
}

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(`/my-artworks/${id}/edit`);
  const work = /^\d+$/.test(id) ? await getWork(id) : null;
  if (!work || work.userId !== user.id) notFound();
  return (
    <>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <h1 className="display text-5xl md:text-6xl">Edit artwork</h1>
        <StatusBadge status={work.status} />
      </div>
      <div className="mt-12">
        <ArtworkForm initial={work} />
      </div>
    </>
  );
}
