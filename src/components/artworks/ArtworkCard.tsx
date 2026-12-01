import Link from "next/link";
import type { Artwork } from "@/lib/types";
import { getArtist } from "@/lib/data";
import { cn } from "@/lib/utils";
import { ArtImage } from "@/components/ui/ArtImage";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";

interface Props {
  artwork: Artwork;
  /** "natural" keeps the work's proportions; "fixed" crops to a uniform tile. */
  layout?: "natural" | "fixed";
  className?: string;
  sizes?: string;
}

export function ArtworkCard({ artwork, layout = "natural", className, sizes }: Props) {
  const artist = getArtist(artwork.artistId);
  return (
    <div className="group/card relative">
      <Link href={`/artworks/${artwork.id}`} className={cn("group block", className)}>
        <div className="overflow-hidden bg-canvas p-[7%] transition-colors duration-700 group-hover:bg-stone">
          <div className="frame-light transition-transform duration-700 ease-gallery group-hover:-translate-y-1.5 group-hover:scale-[1.015]">
            <ArtImage
              src={artwork.image}
              alt={artwork.altText}
              blurDataURL={artwork.blurDataURL}
              aspect={layout === "fixed" ? 4 / 5 : artwork.aspect}
              sizes={sizes ?? "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"}
            />
          </div>
        </div>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="line-clamp-2 font-serif text-xl leading-tight">{artwork.shortTitle}</h3>
            <p className="mt-1 text-[13px] text-graphite">
              {artist?.name}, {artwork.dateDisplay}
            </p>
          </div>
          <p className="shrink-0 pt-1 text-[11px] uppercase tracking-[0.14em] text-taupe">{artwork.type}</p>
        </div>
      </Link>
      <FavoriteButton artRef={artwork.id} title={artwork.shortTitle} variant="overlay" className="absolute right-3 top-3 z-10" />
    </div>
  );
}
