import Link from "next/link";
import { communityHref, communityImageUrl, type CommunityWork } from "@/lib/community-shared";
import { ArtImage } from "@/components/ui/ArtImage";
import { cn } from "@/lib/utils";
import { communityRef } from "@/lib/favorites-shared";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";

/** A community artwork card, matching the museum ArtworkCard style. */
export function CommunityCard({ work, className }: { work: CommunityWork; className?: string }) {
  const aspect = work.imageWidth / work.imageHeight;
  return (
    <div className="group/card relative">
      <Link href={communityHref(work.id)} className={cn("group block", className)}>
        <div className="flex aspect-[4/5] items-center justify-center overflow-hidden bg-canvas p-[10%] transition-colors duration-700 group-hover:bg-stone">
          <div
            className="frame-light w-full transition-transform duration-700 ease-gallery group-hover:-translate-y-1.5 group-hover:scale-[1.015]"
            style={{ maxWidth: aspect >= 4 / 5 ? "100%" : `${(aspect / (4 / 5)) * 100}%` }}
          >
            <ArtImage
              src={communityImageUrl(work, "texture")}
              alt={`${work.title}, by ${work.artistName}`}
              blurDataURL={work.blurDataURL}
              aspect={aspect}
              unoptimized
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            />
          </div>
        </div>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="line-clamp-2 font-serif text-xl leading-tight">{work.title}</h3>
            <p className="mt-1 text-[13px] text-graphite">
              {work.artistName}, {work.year}
            </p>
          </div>
          <p className="shrink-0 pt-1 text-[11px] uppercase tracking-[0.14em] text-taupe">{work.category}</p>
        </div>
      </Link>
      <FavoriteButton artRef={communityRef(work.id)} title={work.title} variant="overlay" className="absolute right-3 top-3 z-10" />
    </div>
  );
}
