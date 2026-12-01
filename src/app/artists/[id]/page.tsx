import type { Metadata } from "next";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/ui/DetailSkeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, MapPin } from "lucide-react";
import { artists, getArtist, getArtwork, getArtworksByArtist, getExhibitionsForArtist } from "@/lib/data";
import { formatRange, lifespan } from "@/lib/utils";
import { ArtImage } from "@/components/ui/ArtImage";
import { ArtworkCard } from "@/components/artworks/ArtworkCard";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

export function generateStaticParams() {
  return artists.map((a) => ({ id: a.id }));
}

export async function generateMetadata({ params }: PageProps<"/artists/[id]">): Promise<Metadata> {
  const { id } = await params;
  const artist = getArtist(id);
  return artist ? { title: artist.name, description: artist.shortBio } : { title: "Artist not found" };
}

export default function ArtistPage({ params }: PageProps<"/artists/[id]">) {
  // Reading params streams; the fallback keeps client navigations instant.
  return (
    <Suspense fallback={<DetailSkeleton label="Loading artist" />}>
      <ArtistContent params={params} />
    </Suspense>
  );
}

async function ArtistContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const artist = getArtist(id);
  if (!artist) notFound();

  const works = getArtworksByArtist(artist.id);
  const featured = getArtwork(artist.featuredWorkId);
  const shows = getExhibitionsForArtist(artist.id);
  const index = artists.indexOf(artist);
  const next = artists[(index + 1) % artists.length];

  return (
    <>
      <section className="container-page pt-24 md:pt-28">
        <Link href="/artists" className="group inline-flex items-center gap-2 text-[13px] text-graphite hover:text-ink">
          <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" /> All artists
        </Link>
      </section>

      {/* Header */}
      <section className="container-page grid gap-12 pb-20 pt-10 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-5">
          {featured && (
            <>
              <Link href={`/artworks/${featured.id}`} className="group block bg-canvas p-[8%]">
                <div className="frame transition-transform duration-700 ease-gallery group-hover:scale-[1.01]">
                  <ArtImage
                    src={featured.image}
                    alt={featured.altText}
                    blurDataURL={featured.blurDataURL}
                    aspect={featured.aspect}
                    sizes="(min-width:1024px) 40vw, 100vw"
                    priority
                  />
                </div>
              </Link>
              <p className="mt-3 text-[11px] text-taupe">
                {featured.shortTitle}, {featured.dateDisplay} · {featured.source.museum}
              </p>
            </>
          )}
        </Reveal>
        <div className="lg:col-span-7 lg:pt-6">
          <Reveal delay={0.1}>
            <p className="eyebrow">
              {artist.discipline} · {lifespan(artist)}
            </p>
            <h1 className="display mt-5 text-6xl md:text-7xl">{artist.name}</h1>
            <p className="mt-5 flex items-center gap-2 text-sm text-graphite">
              <MapPin className="size-4" strokeWidth={1.5} /> {artist.nationality}
            </p>
            <p className="mt-10 font-serif text-2xl leading-snug md:text-3xl">{artist.shortBio}</p>
          </Reveal>

          <Reveal delay={0.2}>
            <div className="mt-12 grid gap-8 sm:grid-cols-3">
              <div>
                <p className="eyebrow">Movement</p>
                <p className="mt-2 text-sm">{artist.movement}</p>
              </div>
              <div>
                <p className="eyebrow">Works at Artora</p>
                <p className="mt-2 text-sm">{works.length}</p>
              </div>
              <div>
                <p className="eyebrow">Palette</p>
                <div className="mt-3 flex gap-1.5">
                  {works.map((w) => (
                    <span
                      key={w.id}
                      className="size-5 rounded-full ring-1 ring-ink/10"
                      style={{ background: w.dominantColor }}
                      title={`Dominant color of ${w.shortTitle}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.25}>
            <div className="mt-14 space-y-5 border-t border-ink/10 pt-10 text-[15px] leading-relaxed text-graphite">
              <p className="eyebrow !text-ink">Biography</p>
              {artist.fullBio.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
              <a
                href={`https://www.artic.edu/artists/${artist.aicId}`}
                target="_blank"
                rel="noreferrer"
                className="link-underline inline-flex items-center gap-1 pb-0.5 text-[13px] text-ink"
              >
                Artist record at the Art Institute of Chicago <ArrowUpRight className="size-3" />
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Works */}
      <section className="bg-canvas py-24">
        <div className="container-page">
          <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">Selected works</p>
              <h2 className="display mt-4 text-5xl">In the collection</h2>
            </div>
            <ButtonLink href={`/gallery?room=${works[0]?.collection ?? "all"}&artwork=${works[0]?.id ?? ""}`} variant="outline" arrow>
              See in the gallery
            </ButtonLink>
          </Reveal>
          <div className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {works.map((w, i) => (
              <Reveal key={w.id} delay={i * 0.08}>
                <ArtworkCard artwork={w} layout="fixed" className="[&>div:first-child]:bg-stone/60" />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Exhibitions */}
      <section className="container-page py-24">
        <Reveal>
          <p className="eyebrow">Exhibition participation</p>
          <h2 className="display mt-4 text-5xl">At Artora</h2>
        </Reveal>
        {shows.length === 0 ? (
          <p className="mt-10 text-sm text-graphite">Not yet featured in an Artora exhibition — but always on view in the gallery.</p>
        ) : (
          <ul className="mt-12 border-t border-ink/10">
            {shows.map((s, i) => {
              const cover = getArtwork(s.coverArtworkId);
              return (
                <li key={s.id} className="border-b border-ink/10">
                  <Reveal delay={i * 0.06}>
                    <Link href={`/exhibitions#${s.id}`} className="group grid grid-cols-[64px_1fr_auto] items-center gap-6 py-6 md:grid-cols-[80px_1fr_220px_120px]">
                      <div className="w-16 md:w-20">
                        {cover && <ArtImage src={cover.image} alt="" blurDataURL={cover.blurDataURL} aspect={1} sizes="80px" />}
                      </div>
                      <div>
                        <p className="font-serif text-2xl transition-all duration-500 group-hover:italic">{s.title}</p>
                        <p className="mt-1 text-sm text-graphite">{s.subtitle}</p>
                      </div>
                      <p className="hidden text-sm text-graphite md:block">{formatRange(s.startDate, s.endDate)}</p>
                      <span className="flex items-center justify-end gap-2 text-[11px] uppercase tracking-[0.16em] text-taupe">
                        {s.status}
                        <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Next artist */}
      <Link href={`/artists/${next.id}`} className="group block border-t border-ink/10">
        <div className="container-page flex items-center justify-between gap-6 py-16">
          <div>
            <p className="eyebrow">Next artist</p>
            <p className="display mt-3 text-5xl transition-all duration-700 ease-gallery group-hover:translate-x-2 group-hover:italic md:text-7xl">
              {next.name}
            </p>
          </div>
          <span className="grid size-16 shrink-0 place-items-center rounded-full border border-ink/15 transition-colors group-hover:bg-ink group-hover:text-paper">
            <ArrowUpRight className="size-5" />
          </span>
        </div>
      </Link>
    </>
  );
}
