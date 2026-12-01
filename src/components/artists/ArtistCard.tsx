import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Artist } from "@/lib/types";
import { getArtwork } from "@/lib/data";
import { ArtImage } from "@/components/ui/ArtImage";
import { cn, lifespan } from "@/lib/utils";

export function ArtistCard({ artist, className }: { artist: Artist; className?: string }) {
  const work = getArtwork(artist.featuredWorkId);
  return (
    <Link href={`/artists/${artist.id}`} className={cn("group block", className)}>
      <div className="relative overflow-hidden">
        {work && (
          <ArtImage
            src={work.image}
            alt={`${work.shortTitle}, a work by ${artist.name}`}
            blurDataURL={work.blurDataURL}
            aspect={4 / 5}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            imgClassName="transition-transform duration-[1.4s] ease-gallery group-hover:scale-105"
          />
        )}
        <span className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-paper/90 opacity-0 backdrop-blur transition-all duration-500 ease-gallery group-hover:opacity-100">
          <ArrowUpRight className="size-4" />
        </span>
        <span className="absolute bottom-4 left-4 rounded-full bg-paper/85 px-3 py-1 text-[11px] tracking-wide backdrop-blur">
          {artist.movement}
        </span>
      </div>
      <h3 className="mt-5 font-serif text-2xl leading-tight">{artist.name}</h3>
      <p className="mt-1 text-[12px] uppercase tracking-[0.16em] text-taupe">
        {artist.nationality} · {lifespan(artist)}
      </p>
      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-graphite">{artist.shortBio}</p>
    </Link>
  );
}
