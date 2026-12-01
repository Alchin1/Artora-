import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { collections, exhibitions, getArtist, getArtwork, getArtworksByCollection } from "@/lib/data";
import type { Artwork, Exhibition } from "@/lib/types";
import { cn, formatRange } from "@/lib/utils";
import { ArtImage } from "@/components/ui/ArtImage";
import { ButtonLink } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { DemoNotice } from "@/components/ui/DemoNotice";

export const metadata: Metadata = {
  title: "Exhibitions & Collections",
  description: "Current, upcoming and past exhibitions at Artora, alongside our curated thematic collections.",
};

const wallTones = ["#e9e2d6", "#e4e2dc", "#ece4da"];

export default function ExhibitionsPage() {
  const onView = exhibitions.filter((e) => e.status !== "past");
  const past = exhibitions.filter((e) => e.status === "past");

  return (
    <>
      <PageHero
        eyebrow="Exhibitions & Collections"
        title={
          <>
            Stories told <em>in rooms.</em>
          </>
        }
        intro="Our exhibitions bring artists into conversation; our collections gather works by mood and material. Both are hung as rooms you can walk."
      >
        <nav className="mt-10 flex flex-wrap gap-2 text-[13px]" aria-label="On this page">
          {[
            ["#on-view", "On view"],
            ["#collections", "Collections"],
            ["#archive", "Archive"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="rounded-full border border-ink/10 px-5 py-2.5 transition-colors hover:bg-ink hover:text-paper">
              {label}
            </a>
          ))}
        </nav>
      </PageHero>

      {/* On view & upcoming */}
      <section id="on-view" className="scroll-mt-24 space-y-6 pb-24">
        {onView.map((ex, i) => (
          <ExhibitionBanner key={ex.id} exhibition={ex} flip={i % 2 === 1} tone={wallTones[i % wallTones.length]} />
        ))}
      </section>

      {/* Collections */}
      <section id="collections" className="scroll-mt-24 bg-ink py-24 text-paper md:py-32">
        <div className="container-page">
          <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow !text-paper/50">Curated collections</p>
              <h2 className="display mt-4 text-5xl md:text-7xl">
                Permanent <em className="text-[#c99a62]">rooms.</em>
              </h2>
            </div>
            <p className="max-w-sm text-[15px] leading-relaxed text-paper/60">
              Five thematic collections, always open. Each becomes a room in the virtual gallery.
            </p>
          </Reveal>

          <div className="mt-16 grid gap-6 md:grid-cols-2">
            {collections.map((c, i) => {
              const cover = getArtwork(c.coverArtworkId) as Artwork;
              const count = getArtworksByCollection(c.id).length;
              return (
                <Reveal key={c.id} delay={(i % 2) * 0.1} className={cn(i === 0 && "md:col-span-2")}>
                  <Link
                    href={`/gallery?room=${c.id}`}
                    className={cn(
                      "group relative flex h-full flex-col overflow-hidden text-ink",
                      i === 0 ? "md:flex-row md:items-center" : "",
                    )}
                    style={{ background: c.wall }}
                  >
                    <div className={cn("flex items-center justify-center p-10", i === 0 ? "md:w-1/2 md:p-16" : "aspect-[4/3]")}>
                      <div
                        className="frame w-full transition-transform duration-1000 ease-gallery group-hover:scale-[1.03]"
                        style={{ maxWidth: cover.aspect >= 1 ? "80%" : `${cover.aspect * (i === 0 ? 70 : 52)}%` }}
                      >
                        <ArtImage src={cover.image} alt={cover.title} aspect={cover.aspect} sizes="40vw" />
                      </div>
                    </div>
                    <div className={cn("flex flex-1 flex-col justify-end p-8 pt-0", i === 0 && "md:p-16")}>
                      <p className="eyebrow">
                        {c.subtitle} · {count} works
                      </p>
                      <h3 className={cn("display mt-3", i === 0 ? "text-6xl md:text-7xl" : "text-5xl")}>{c.title}</h3>
                      <p className="mt-4 max-w-md text-sm leading-relaxed text-graphite">{c.description}</p>
                      <span className="mt-6 inline-flex items-center gap-2 text-[13px]">
                        <span className="link-underline pb-0.5 group-hover:[background-size:100%_1px]">Enter room</span>
                        <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Archive */}
      <section id="archive" className="container-page scroll-mt-24 py-24 md:py-32">
        <Reveal>
          <p className="eyebrow">Past exhibitions</p>
          <h2 className="display mt-4 text-5xl md:text-6xl">The archive</h2>
        </Reveal>
        <div className="mt-14 grid gap-x-8 gap-y-16 md:grid-cols-3">
          {past.map((ex, i) => {
            const cover = getArtwork(ex.coverArtworkId) as Artwork;
            return (
              <Reveal key={ex.id} delay={i * 0.08}>
                <article id={ex.id} className="group scroll-mt-28">
                  <div className="flex aspect-[4/3] items-center justify-center bg-canvas p-8 grayscale-[35%] transition duration-700 group-hover:grayscale-0">
                    <div className="frame-light w-full" style={{ maxWidth: cover.aspect >= 1 ? "85%" : `${cover.aspect * 62}%` }}>
                      <ArtImage src={cover.image} alt={cover.title} aspect={cover.aspect} sizes="30vw" />
                    </div>
                  </div>
                  <p className="mt-5 text-xs text-taupe">{formatRange(ex.startDate, ex.endDate)}</p>
                  <h3 className="display mt-2 text-3xl">{ex.title}</h3>
                  <p className="mt-1 font-serif text-lg italic text-graphite">{ex.subtitle}</p>
                  <p className="mt-3 text-sm leading-relaxed text-graphite">{ex.description}</p>
                  <p className="mt-3 text-xs text-taupe">Curated by {ex.curator}</p>
                </article>
              </Reveal>
            );
          })}
        </div>
        <DemoNotice className="mt-16">Demo content — exhibitions, curators and dates are fictional.</DemoNotice>
      </section>
    </>
  );
}

function ExhibitionBanner({ exhibition: ex, flip, tone }: { exhibition: Exhibition; flip: boolean; tone: string }) {
  const cover = getArtwork(ex.coverArtworkId) as Artwork;
  const works = ex.artworkIds.map((id) => getArtwork(id)).filter((w): w is Artwork => Boolean(w) && w!.id !== cover.id);

  return (
    <article id={ex.id} className="container-page scroll-mt-24">
      <div className="grid overflow-hidden lg:grid-cols-2" style={{ background: tone }}>
        <Reveal className={cn("flex items-center justify-center p-10 md:p-20", flip && "lg:order-2")}>
          <div className="frame w-full" style={{ maxWidth: cover.aspect >= 1 ? "100%" : `${cover.aspect * 85}%` }}>
            <ArtImage src={cover.image} alt={cover.title} aspect={cover.aspect} sizes="(min-width:1024px) 40vw, 90vw" />
          </div>
        </Reveal>
        <Reveal delay={0.1} className="flex flex-col justify-center p-8 pt-0 md:p-16 lg:pt-16">
          <p className="eyebrow flex items-center gap-2">
            <span className={cn("size-1.5 rounded-full", ex.status === "current" ? "animate-pulse bg-accent" : "bg-taupe")} />
            {ex.status === "current" ? "Now on view" : "Coming soon"}
          </p>
          <h2 className="display mt-5 text-6xl md:text-7xl">{ex.title}</h2>
          <p className="mt-3 font-serif text-2xl italic text-graphite">{ex.subtitle}</p>
          <p className="mt-6 max-w-lg leading-relaxed text-graphite">{ex.description}</p>
          <dl className="mt-8 grid max-w-lg grid-cols-2 gap-5 border-t border-ink/10 pt-6 text-sm">
            <div>
              <dt className="eyebrow">Dates</dt>
              <dd className="mt-1.5">{formatRange(ex.startDate, ex.endDate)}</dd>
            </div>
            <div>
              <dt className="eyebrow">Location</dt>
              <dd className="mt-1.5">{ex.location}</dd>
            </div>
            <div className="col-span-2">
              <dt className="eyebrow">Artists</dt>
              <dd className="mt-1.5">
                {ex.artistIds.map((id, i) => (
                  <span key={id}>
                    {i > 0 && ", "}
                    <Link href={`/artists/${id}`} className="link-underline">
                      {getArtist(id)?.name}
                    </Link>
                  </span>
                ))}
              </dd>
            </div>
          </dl>
          <div className="mt-8 flex items-center gap-3">
            {works.slice(0, 3).map((w) => (
              <Link key={w.id} href={`/artworks/${w.id}`} className="w-14 transition-transform hover:-translate-y-1" title={w.title}>
                <ArtImage src={w.image} alt={w.title} aspect={1} sizes="56px" />
              </Link>
            ))}
            <ButtonLink href={`/artworks/${cover.id}`} variant="outline" arrow className="ml-2">
              View works
            </ButtonLink>
          </div>
        </Reveal>
      </div>
    </article>
  );
}
