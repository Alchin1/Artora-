import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Ruler, Tag } from "lucide-react";
import { artworks, getArtist, getArtwork, getCollection, getRelatedArtworks } from "@/lib/data";
import { formatPrice } from "@/lib/utils";
import { ArtImage } from "@/components/ui/ArtImage";
import { ArtworkCard } from "@/components/artworks/ArtworkCard";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { InquiryButton } from "@/components/artworks/InquiryButton";

export function generateStaticParams() {
  return artworks.map((a) => ({ id: a.id }));
}

export async function generateMetadata({ params }: PageProps<"/artworks/[id]">): Promise<Metadata> {
  const { id } = await params;
  const art = getArtwork(id);
  if (!art) return { title: "Artwork not found" };
  return { title: `${art.title} — ${getArtist(art.artistId)?.name}`, description: art.description };
}

export default async function ArtworkPage({ params }: PageProps<"/artworks/[id]">) {
  const { id } = await params;
  const art = getArtwork(id);
  if (!art) notFound();

  const artist = getArtist(art.artistId)!;
  const collection = getCollection(art.collection);
  const related = getRelatedArtworks(art.id, 4);

  return (
    <>
      <section className="container-page pt-24 md:pt-28">
        <Link href="/gallery" className="group inline-flex items-center gap-2 text-[13px] text-graphite hover:text-ink">
          <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" /> Back to gallery
        </Link>
      </section>

      <section className="container-page grid gap-12 pb-24 pt-8 lg:grid-cols-12 lg:gap-16">
        {/* Artwork on its wall */}
        <Reveal className="lg:col-span-7">
          <div className="flex min-h-[60vh] items-center justify-center bg-canvas px-[9%] py-[12%] lg:sticky lg:top-24">
            <div
              className="frame w-full"
              style={{ maxWidth: art.aspect < 1 ? `${Math.max(art.aspect * 100, 55)}%` : "100%" }}
            >
              <ArtImage src={art.image} alt={`${art.title} by ${artist.name}`} aspect={art.aspect} sizes="(min-width:1024px) 55vw, 100vw" priority />
            </div>
          </div>
        </Reveal>

        {/* Information */}
        <div className="lg:col-span-5 lg:pt-8">
          <Reveal delay={0.1}>
            {collection && (
              <Link href={`/gallery?room=${collection.id}`} className="eyebrow link-underline pb-0.5">
                {collection.subtitle} · {collection.title}
              </Link>
            )}
            <h1 className="display mt-5 text-6xl md:text-7xl">{art.title}</h1>
            <p className="mt-4 text-lg text-graphite">
              <Link href={`/artists/${artist.id}`} className="link-underline pb-0.5 text-ink">
                {artist.name}
              </Link>
              , {art.year}
            </p>
          </Reveal>

          <Reveal delay={0.15}>
            <dl className="mt-10 divide-y divide-ink/10 border-y border-ink/10 text-sm">
              {[
                ["Year", art.year],
                ["Medium", art.medium],
                ["Dimensions", art.dimensions],
                ["Era", art.era],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 py-4">
                  <dt className="text-taupe">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
              <div>
                <p className="eyebrow">{art.price ? "Price" : "Availability"}</p>
                <p className="display mt-2 text-4xl">{formatPrice(art.price)}</p>
              </div>
              <InquiryButton title={art.title} available={art.price !== null} />
            </div>
            <DemoNotice className="mt-4">Demo listing — purchases and inquiries are not processed.</DemoNotice>
          </Reveal>

          <Reveal delay={0.2}>
            <div className="mt-14">
              <p className="eyebrow">Curatorial note</p>
              <p className="mt-5 font-serif text-2xl leading-snug">{art.description}</p>
              <div className="mt-6 flex gap-6 text-xs text-taupe">
                <span className="flex items-center gap-1.5">
                  <Ruler className="size-3.5" /> Shown at true relative scale in the gallery
                </span>
                <span className="flex items-center gap-1.5">
                  <Tag className="size-3.5" /> Ref. AR-{String(artworks.indexOf(art) + 101)}
                </span>
              </div>
            </div>
          </Reveal>

          {/* About the artist */}
          <Reveal delay={0.25}>
            <div className="mt-14 flex gap-5 bg-canvas p-6">
              <div className="w-24 shrink-0">
                <ArtImage src={artist.portrait} alt={`Portrait of ${artist.name}`} aspect={4 / 5} sizes="96px" />
              </div>
              <div className="min-w-0">
                <p className="eyebrow">About the artist</p>
                <p className="mt-2 font-serif text-2xl">{artist.name}</p>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-graphite">{artist.shortBio}</p>
                <Link href={`/artists/${artist.id}`} className="link-underline mt-3 inline-flex items-center gap-1 pb-0.5 text-[13px]">
                  View profile <ArrowUpRight className="size-3" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-ink/10 bg-paper py-24">
          <div className="container-page">
            <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="eyebrow">Related works</p>
                <h2 className="display mt-4 text-5xl">
                  You may also <em>linger</em> here.
                </h2>
              </div>
              <ButtonLink href={`/gallery?room=${art.collection}`} variant="outline" arrow>
                Enter this room
              </ButtonLink>
            </Reveal>
            <div className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((r, i) => (
                <Reveal key={r.id} delay={i * 0.08}>
                  <ArtworkCard artwork={r} layout="fixed" />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
