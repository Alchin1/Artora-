import type { ReactNode } from "react";
import { getArtwork, getArtist } from "@/lib/data";
import { ArtImage } from "@/components/ui/ArtImage";
import { Reveal } from "@/components/ui/Reveal";

/** Two-column layout for the account pages: a museum work on the left, the form on the right. */
export function AuthLayout({ artworkId, eyebrow, title, intro, children }: { artworkId: string; eyebrow: string; title: ReactNode; intro: string; children: ReactNode }) {
  const art = getArtwork(artworkId)!;
  return (
    <section className="container-page grid min-h-[100svh] items-center gap-12 pb-20 pt-28 lg:grid-cols-12 lg:gap-16 lg:pt-24">
      <Reveal className="hidden lg:col-span-6 lg:block">
        <div className="flex aspect-[4/5] items-center justify-center bg-canvas p-[12%]">
          <div className="frame w-full" style={{ maxWidth: art.aspect >= 1 ? "100%" : `${art.aspect * 100}%` }}>
            <ArtImage src={art.image} alt={art.altText} blurDataURL={art.blurDataURL} aspect={art.aspect} sizes="40vw" priority />
          </div>
        </div>
        <p className="mt-3 text-[11px] text-taupe">
          {art.shortTitle}, {getArtist(art.artistId)?.name}, {art.dateDisplay} · {art.source.museum}
        </p>
      </Reveal>
      <Reveal delay={0.1} className="mx-auto w-full max-w-md lg:col-span-5 lg:col-start-8">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display mt-4 text-5xl md:text-6xl">{title}</h1>
        <p className="mt-5 text-[15px] leading-relaxed text-graphite">{intro}</p>
        <div className="mt-10">{children}</div>
      </Reveal>
    </section>
  );
}
