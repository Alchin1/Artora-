import type { Metadata } from "next";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/ui/DetailSkeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Box, Landmark, MessageCircle } from "lucide-react";
import { artworks, getArtist, getArtwork, getCollection, getRelatedArtworks } from "@/lib/data";
import { lifespan } from "@/lib/utils";
import { ArtImage } from "@/components/ui/ArtImage";
import { ArtworkCard } from "@/components/artworks/ArtworkCard";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";

export function generateStaticParams() {
  return artworks.map((a) => ({ id: a.id }));
}

export async function generateMetadata({ params }: PageProps<"/artworks/[id]">): Promise<Metadata> {
  const { id } = await params;
  const art = getArtwork(id);
  if (!art) return { title: "Artwork not found" };
  const artist = getArtist(art.artistId);
  return {
    title: `${art.shortTitle} — ${artist?.name}`,
    description: art.description.slice(0, 160),
    openGraph: { images: [{ url: art.image, alt: art.altText }] },
  };
}

export default function ArtworkPage({ params }: PageProps<"/artworks/[id]">) {
  // Reading params streams; the fallback keeps client navigations instant.
  return (
    <Suspense fallback={<DetailSkeleton label="Loading artwork" />}>
      <ArtworkContent params={params} />
    </Suspense>
  );
}

async function ArtworkContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const art = getArtwork(id);
  if (!art) notFound();

  const artist = getArtist(art.artistId)!;
  const artistWork = getArtwork(artist.featuredWorkId);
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
            <div className="frame w-full" style={{ maxWidth: art.aspect < 1 ? `${Math.max(art.aspect * 100, 55)}%` : "100%" }}>
              <ArtImage
                src={art.image}
                alt={art.altText}
                blurDataURL={art.blurDataURL}
                aspect={art.aspect}
                sizes="(min-width:1024px) 55vw, 100vw"
                priority
              />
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
            <h1 className="display mt-5 text-5xl md:text-6xl">{art.shortTitle}</h1>
            {art.title !== art.shortTitle && <p className="mt-3 text-sm leading-relaxed text-taupe">{art.title}</p>}
            <p className="mt-4 text-lg text-graphite">
              <Link href={`/artists/${artist.id}`} className="link-underline pb-0.5 text-ink">
                {artist.name}
              </Link>
              , {art.dateDisplay}
            </p>
          </Reveal>

          <Reveal delay={0.15}>
            <dl className="mt-10 divide-y divide-ink/10 border-y border-ink/10 text-sm">
              {[
                ["Date", art.dateDisplay],
                ["Medium", art.medium],
                ["Dimensions", art.dimensions],
                ["Origin", art.source.placeOfOrigin],
                ["Period", art.era],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-6 py-4">
                    <dt className="shrink-0 text-taupe">{k}</dt>
                    <dd className="text-right">{v}</dd>
                  </div>
                ))}
            </dl>

            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href={`/gallery?room=${art.collection}&artwork=${art.id}`}>
                <Box className="size-3.5" /> See it in the 3D gallery
              </ButtonLink>
              <FavoriteButton artRef={art.id} title={art.shortTitle} />
              <ButtonLink href={`/contact?artwork=${art.id}`} variant="outline">
                <MessageCircle className="size-3.5" /> Ask about this work
              </ButtonLink>
            </div>
          </Reveal>

          <Reveal delay={0.2}>
            <div className="mt-14">
              <p className="eyebrow">{art.descriptionSource === "museum" ? "About the work" : "Artora note"}</p>
              <p className="mt-5 font-serif text-xl leading-snug md:text-2xl">{art.description}</p>
              {art.descriptionSource === "museum" && (
                <p className="mt-4 text-xs text-taupe">
                  Text: {art.source.museum}, licensed under{" "}
                  <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline underline-offset-2">
                    CC BY 4.0
                  </a>
                  .
                </p>
              )}
            </div>
          </Reveal>

          {/* Source & rights */}
          <Reveal delay={0.25}>
            <div className="mt-14 border border-ink/10 p-6">
              <p className="eyebrow flex items-center gap-2">
                <Landmark className="size-3.5" /> Collection
              </p>
              <p className="mt-3 text-sm">{art.source.museum}</p>
              <p className="mt-1 text-sm text-graphite">{art.source.creditLine}</p>
              <p className="mt-1 text-xs text-taupe">Reference {art.source.referenceNumber} · Public domain (CC0)</p>
              <a
                href={art.source.url}
                target="_blank"
                rel="noreferrer"
                className="link-underline mt-4 inline-flex items-center gap-1 pb-0.5 text-[13px]"
              >
                View the museum record <ArrowUpRight className="size-3" />
              </a>
            </div>
          </Reveal>

          {/* About the artist */}
          <Reveal delay={0.3}>
            <div className="mt-6 flex gap-5 bg-canvas p-6">
              {artistWork && (
                <div className="w-24 shrink-0">
                  <ArtImage src={artistWork.image} alt="" blurDataURL={artistWork.blurDataURL} aspect={4 / 5} sizes="96px" />
                </div>
              )}
              <div className="min-w-0">
                <p className="eyebrow">About the artist</p>
                <p className="mt-2 font-serif text-2xl">{artist.name}</p>
                <p className="text-xs text-taupe">
                  {artist.nationality}, {lifespan(artist)}
                </p>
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
