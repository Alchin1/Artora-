import Link from "next/link";
import { ArrowUpRight, Clock, Compass, Sparkles } from "lucide-react";
import {
  artists,
  artworks,
  collections,
  exhibitions,
  getArtist,
  getArtwork,
  getArtworksByCollection,
} from "@/lib/data";
import type { Artwork } from "@/lib/types";
import { formatRange } from "@/lib/utils";
import { HeroArt } from "@/components/home/HeroArt";
import { CollectionsList } from "@/components/home/CollectionsList";
import { GalleryPreview } from "@/components/home/GalleryPreview";
import { Newsletter } from "@/components/home/Newsletter";
import { ArtistCard } from "@/components/artists/ArtistCard";
import { ArtImage } from "@/components/ui/ArtImage";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

const must = (id: string) => getArtwork(id) as Artwork;

export default function HomePage() {
  const heroWorks: [Artwork, Artwork, Artwork] = [must("the-bedroom"), must("self-portrait-1887"), must("the-great-wave")];
  const featured = exhibitions.find((e) => e.status === "current")!;
  const featuredCover = must(featured.coverArtworkId);
  const featuredArtists = ["claude-monet", "vincent-van-gogh", "katsushika-hokusai", "mary-cassatt"].map(
    (id) => artists.find((a) => a.id === id)!,
  );
  const collectionItems = collections.map((c) => ({
    collection: c,
    cover: must(c.coverArtworkId),
    count: getArtworksByCollection(c.id).length,
  }));
  const previewWorks = ["bordighera", "water-lilies", "the-bedroom", "a-sunday-on-la-grande-jatte", "improvisation-no-30-cannons"].map(must);

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="container-page grid min-h-[100svh] items-center gap-12 pb-16 pt-28 lg:grid-cols-12 lg:pt-24">
          <div className="lg:col-span-6">
            <Reveal>
              <p className="eyebrow flex items-center gap-3">
                <span className="h-px w-8 bg-taupe" /> Virtual Art Gallery
              </p>
            </Reveal>
            <Reveal delay={0.08}>
              <h1 className="display mt-7 text-[clamp(4.5rem,11vw,10rem)]">
                Step
                <br />
                Into <em className="text-taupe">Art.</em>
              </h1>
            </Reveal>
            <Reveal delay={0.16}>
              <p className="mt-8 max-w-md text-base leading-relaxed text-graphite md:text-lg">
                Artora is a virtual gallery for slow looking. Walk through curated rooms of public-domain masterpieces and
                spend time with every work, in 3D, from anywhere and at any hour.
              </p>
            </Reveal>
            <Reveal delay={0.24} className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/gallery" arrow>
                Explore Gallery
              </ButtonLink>
              <ButtonLink href="/exhibitions" variant="outline">
                View Collections
              </ButtonLink>
            </Reveal>
            <Reveal delay={0.32}>
              <dl className="mt-16 grid max-w-md grid-cols-3 gap-6 border-t border-ink/10 pt-6">
                {[
                  [artworks.length, "Works on view"],
                  [artists.length, "Artists"],
                  [collections.length, "Rooms"],
                ].map(([n, label]) => (
                  <div key={label}>
                    <dt className="sr-only">{label}</dt>
                    <dd className="display text-4xl">{n}</dd>
                    <dd className="mt-1 text-[11px] uppercase tracking-[0.16em] text-taupe">{label}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
          <div className="lg:col-span-6">
            <HeroArt works={heroWorks} />
          </div>
        </div>
      </section>

      {/* ── Featured exhibition ──────────────────────────── */}
      <section className="bg-canvas py-24 md:py-36">
        <div className="container-page grid items-center gap-14 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <Link href="/exhibitions" className="group block bg-stone/60 p-[8%]">
              <div className="frame mx-auto max-w-md transition-transform duration-1000 ease-gallery group-hover:scale-[1.02]">
                <ArtImage src={featuredCover.image} alt={featuredCover.altText} blurDataURL={featuredCover.blurDataURL} aspect={featuredCover.aspect} sizes="40vw" />
              </div>
            </Link>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-5">
            <p className="eyebrow flex items-center gap-2">
              <span className="size-1.5 animate-pulse rounded-full bg-accent" /> Now showing
            </p>
            <h2 className="display mt-5 text-6xl md:text-7xl">{featured.title}</h2>
            <p className="mt-3 font-serif text-2xl italic text-graphite">{featured.subtitle}</p>
            <p className="mt-8 leading-relaxed text-graphite">{featured.description}</p>
            <dl className="mt-10 grid grid-cols-2 gap-6 border-t border-ink/10 pt-6 text-sm">
              <div>
                <dt className="eyebrow">Dates</dt>
                <dd className="mt-2">{formatRange(featured.startDate, featured.endDate)}</dd>
              </div>
              <div>
                <dt className="eyebrow">Location</dt>
                <dd className="mt-2">{featured.location}</dd>
              </div>
              <div className="col-span-2">
                <dt className="eyebrow">Artists</dt>
                <dd className="mt-2">{featured.artistIds.map((id) => getArtist(id)?.name).join(", ")}</dd>
              </div>
            </dl>
            <ButtonLink href="/exhibitions" arrow className="mt-10">
              Visit the exhibition
            </ButtonLink>
          </Reveal>
        </div>
      </section>

      {/* ── Featured artists ─────────────────────────────── */}
      <section className="container-page py-24 md:py-36">
        <SectionHeading
          eyebrow="Featured artists"
          title={
            <>
              The hands behind <em>the work.</em>
            </>
          }
          description="Painters and printmakers whose work changed how the world is seen — and still rewards a second look."
          action={
            <ButtonLink href="/artists" variant="outline" arrow>
              All artists
            </ButtonLink>
          }
        />
        <div className="mt-16 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {featuredArtists.map((a, i) => (
            <Reveal key={a.id} delay={i * 0.08}>
              <ArtistCard artist={a} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── Curated collections ──────────────────────────── */}
      <section className="container-page pb-24 md:pb-36">
        <SectionHeading
          eyebrow="Curated collections"
          title={
            <>
              Five rooms, <em>five moods.</em>
            </>
          }
          description="Each collection is hung as its own room in the virtual gallery. Choose one to step inside."
          className="mb-14"
        />
        <CollectionsList items={collectionItems} />
      </section>

      {/* ── Immersive preview ────────────────────────────── */}
      <section className="bg-ink py-24 text-paper md:py-32">
        <div className="container-page">
          <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow !text-paper/50">Immersive preview</p>
              <h2 className="display mt-4 text-5xl md:text-7xl">
                A room you can <em className="text-[#c99a62]">walk.</em>
              </h2>
            </div>
            <p className="max-w-sm text-[15px] leading-relaxed text-paper/60">
              Works hang at their true relative scale, lit as they would be in a real gallery. Hover to pause, or click a
              work to step closer.
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.1} className="mt-14">
          <GalleryPreview works={previewWorks} wall="#efe9df" />
        </Reveal>
        <div className="container-page mt-10 flex justify-center">
          <ButtonLink href="/gallery" variant="light" arrow>
            Enter the 3D gallery
          </ButtonLink>
        </div>
      </section>

      {/* ── About ─────────────────────────────────────────── */}
      <section className="container-page grid gap-16 py-24 md:py-36 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <p className="eyebrow">About Artora</p>
          <h2 className="display mt-4 text-5xl md:text-6xl">
            The gallery, <em>reimagined</em> for the screen.
          </h2>
        </Reveal>
        <div className="lg:col-span-6 lg:col-start-7">
          <Reveal delay={0.1}>
            <p className="font-serif text-2xl leading-snug md:text-3xl">
              We believe great art deserves attention, not scrolling. Artora brings the calm, the scale and the curation
              of a physical gallery to anyone with a screen.
            </p>
          </Reveal>
          <div className="mt-14 grid gap-10 sm:grid-cols-3">
            {[
              { icon: Compass, title: "Curated rooms", body: "Every room is hung around a theme, with a story to follow." },
              { icon: Sparkles, title: "True scale", body: "Works appear at their real relative size and proportion." },
              { icon: Clock, title: "Always open", body: "No queues, no closing time, no distance to travel." },
            ].map(({ icon: Icon, title, body }, i) => (
              <Reveal key={title} delay={0.15 + i * 0.08}>
                <Icon className="size-5 text-taupe" strokeWidth={1.25} />
                <p className="mt-4 font-serif text-xl">{title}</p>
                <p className="mt-2 text-sm leading-relaxed text-graphite">{body}</p>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.3}>
            <Link href="/about" className="link-underline mt-12 inline-flex items-center gap-2 pb-1 text-sm">
              Our story <ArrowUpRight className="size-3.5" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ── Newsletter ───────────────────────────────────── */}
      <section className="container-page pb-24 md:pb-32">
        <Reveal className="relative overflow-hidden bg-graphite px-6 py-16 text-paper md:px-16 md:py-24">
          <div className="relative z-10 grid gap-10 lg:grid-cols-2 lg:items-end">
            <div>
              <p className="eyebrow !text-paper/50">Stay updated</p>
              <h2 className="display mt-4 text-5xl md:text-6xl">
                Be first through <em>the doors.</em>
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-paper/60">
                Openings, artist conversations and new rooms, delivered once a month.
              </p>
            </div>
            <Newsletter />
          </div>
          <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-[#c99a62]/20 blur-3xl" />
        </Reveal>
      </section>
    </>
  );
}
