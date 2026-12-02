import type { Metadata } from "next";
import { Eye, Globe2, Leaf, Scale } from "lucide-react";
import { getArtwork } from "@/lib/data";
import type { Artwork } from "@/lib/types";
import { ArtImage } from "@/components/ui/ArtImage";
import { ButtonLink } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Notice } from "@/components/ui/Notice";

export const metadata: Metadata = {
  title: "About",
  description: "Artora's mission: bringing the calm, scale and curation of a physical gallery to every screen.",
};

// Demo team — fictional people.
const team = [
  { name: "Clara Voss", role: "Founder & Chief Curator", initials: "CV", tone: "#c9a98a" },
  { name: "Theo Lindqvist", role: "Curator, Works on Paper", initials: "TL", tone: "#a8a49c" },
  { name: "Ngozi Ade", role: "Curator, Contemporary", initials: "NA", tone: "#c0643f" },
  { name: "Jun Park", role: "Head of Digital Experience", initials: "JP", tone: "#536b78" },
];

const reasons = [
  { icon: Globe2, title: "Access without borders", body: "A student in Lagos and a collector in Oslo stand in the same room, at the same time, for free." },
  { icon: Eye, title: "Attention over volume", body: "We show fewer works, hung with space around them, so each one can be truly seen." },
  { icon: Scale, title: "Faithful to the object", body: "Proportion, scale and context are preserved — never cropped into a square thumbnail." },
  { icon: Leaf, title: "A lighter footprint", body: "Exhibitions travel the world without crates, flights or climate-controlled trucks." },
];

export default function AboutPage() {
  const wide = getArtwork("a-sunday-on-la-grande-jatte") as Artwork;

  return (
    <>
      <PageHero
        eyebrow="About Artora"
        title={
          <>
            A gallery without walls, <em>open always.</em>
          </>
        }
        intro="Artora is a virtual art gallery built for slow looking — an online space with the calm, scale and care of the world's best exhibition rooms."
      />

      <Reveal className="container-page">
        <div className="bg-canvas px-[6%] py-[8%]">
          <div className="frame mx-auto max-w-5xl">
            <ArtImage src={wide.image} alt={wide.altText} blurDataURL={wide.blurDataURL} aspect={wide.aspect} sizes="90vw" priority />
          </div>
        </div>
      </Reveal>

      {/* What & mission */}
      <section className="container-page grid gap-14 py-24 md:py-32 lg:grid-cols-12">
        <Reveal className="lg:col-span-4">
          <p className="eyebrow">What Artora is</p>
        </Reveal>
        <div className="space-y-6 text-[15px] leading-relaxed text-graphite lg:col-span-7 lg:col-start-6">
          <Reveal>
            <p className="font-serif text-3xl leading-snug text-ink md:text-4xl">
              Most art online is seen in a feed, between adverts, at the size of a thumbnail. We wanted to build the
              opposite.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              Artora presents masterpieces from the public domain in curated virtual rooms. Each work hangs at its true scale,
              under considered light, with a curatorial note beside it. Visitors walk from piece to piece at their own
              pace, the way they would in a physical gallery.
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <p>
              Every image comes from the open-access collection of the Art Institute of Chicago, credited and linked to its museum record. We
              would always rather show twenty-five works well than a thousand works badly.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="bg-ink py-24 text-paper md:py-32">
        <Reveal className="container-page text-center">
          <p className="eyebrow !text-paper/50">Our mission</p>
          <p className="display mx-auto mt-8 max-w-5xl text-5xl md:text-7xl">
            To make every encounter with art feel <em className="text-[#c99a62]">unhurried, generous</em> and open to
            all.
          </p>
        </Reveal>
      </section>

      {/* Why */}
      <section className="container-page py-24 md:py-32">
        <Reveal>
          <p className="eyebrow">Why virtual galleries matter</p>
          <h2 className="display mt-4 max-w-3xl text-5xl md:text-6xl">
            Not a replacement for the gallery — <em>an extension of it.</em>
          </h2>
        </Reveal>
        <div className="mt-16 grid gap-px overflow-hidden border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map(({ icon: Icon, title, body }, i) => (
            <Reveal key={title} delay={i * 0.08} className="bg-paper p-8">
              <Icon className="size-6 text-taupe" strokeWidth={1.25} />
              <p className="mt-10 font-serif text-2xl leading-tight">{title}</p>
              <p className="mt-3 text-sm leading-relaxed text-graphite">{body}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Team */}
      <section className="bg-canvas py-24 md:py-32">
        <div className="container-page">
          <Reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">The studio</p>
              <h2 className="display mt-4 text-5xl md:text-6xl">The people behind the rooms</h2>
            </div>
            <Notice>Illustrative team — the people shown are fictional.</Notice>
          </Reveal>
          <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((p, i) => (
              <Reveal key={p.name} delay={i * 0.08}>
                <div className="relative grid aspect-square place-items-center overflow-hidden" style={{ background: p.tone }}>
                  <span className="display text-8xl text-paper/90">{p.initials}</span>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/15 to-transparent" />
                </div>
                <p className="mt-5 font-serif text-2xl">{p.name}</p>
                <p className="mt-1 text-sm text-graphite">{p.role}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Credits */}
      <section id="credits" className="container-page scroll-mt-24 py-24 md:py-32">
        <div className="grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <p className="eyebrow">Credits</p>
            <h2 className="display mt-4 text-5xl md:text-6xl">
              Where the <em>works</em> come from.
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="space-y-6 text-[15px] leading-relaxed text-graphite lg:col-span-6 lg:col-start-7">
            <p>
              The museum paintings and prints are public-domain works (CC0) from the open-access collection of the{" "}
              <a href="https://www.artic.edu/open-access" target="_blank" rel="noreferrer" className="link-underline pb-0.5 text-ink">
                Art Institute of Chicago
              </a>
              . Each artwork page gives the museum&apos;s credit line and reference number, with a link to its record.
            </p>
            <p>
              Museum descriptions are by the Art Institute of Chicago, licensed under{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="link-underline pb-0.5 text-ink">
                CC BY 4.0
              </a>
              , and are credited where they appear.
            </p>
            <p>Community artworks belong to the members who share them; each confirms they hold the rights to publish their work.</p>
          </Reveal>
        </div>
      </section>

      {/* Contact */}
      <section className="container-page grid items-end gap-10 py-24 md:grid-cols-2 md:py-32">
        <Reveal>
          <p className="eyebrow">Get in touch</p>
          <h2 className="display mt-4 text-5xl md:text-6xl">
            Artists, collectors, <em>institutions</em> — we&apos;d love to hear from you.
          </h2>
        </Reveal>
        <Reveal delay={0.1} className="flex flex-wrap gap-3 md:justify-end">
          <ButtonLink href="/contact" arrow>
            Contact us
          </ButtonLink>
          <ButtonLink href="mailto:hello@artora.example" variant="outline">
            hello@artora.example
          </ButtonLink>
        </Reveal>
      </section>
    </>
  );
}
