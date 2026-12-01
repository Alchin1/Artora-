import Link from "next/link";
import type { Artwork } from "@/lib/types";
import { getArtist } from "@/lib/data";
import { formatPrice, cn } from "@/lib/utils";
import { ArtImage } from "@/components/ui/ArtImage";

interface Props {
  artwork: Artwork;
  /** "natural" keeps the work's proportions; "fixed" crops to a uniform tile. */
  layout?: "natural" | "fixed";
  showPrice?: boolean;
  className?: string;
  sizes?: string;
}

export function ArtworkCard({ artwork, layout = "natural", showPrice = true, className, sizes }: Props) {
  const artist = getArtist(artwork.artistId);
  return (
    <Link href={`/artworks/${artwork.id}`} className={cn("group block", className)}>
      <div className="overflow-hidden bg-canvas p-[7%] transition-colors duration-700 group-hover:bg-stone">
        <div className="frame-light transition-transform duration-700 ease-gallery group-hover:-translate-y-1.5 group-hover:scale-[1.015]">
          <ArtImage
            src={artwork.image}
            alt={`${artwork.title} by ${artist?.name}`}
            aspect={layout === "fixed" ? 4 / 5 : artwork.aspect}
            sizes={sizes ?? "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"}
          />
        </div>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="truncate font-serif text-xl leading-tight">{artwork.title}</h3>
          <p className="mt-1 text-[13px] text-graphite">
            {artist?.name}, {artwork.year}
          </p>
        </div>
        {showPrice && (
          <p className={cn("shrink-0 pt-1 text-[12px]", artwork.price ? "text-ink" : "text-taupe")}>
            {formatPrice(artwork.price)}
          </p>
        )}
      </div>
    </Link>
  );
}
