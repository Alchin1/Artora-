import Image from "next/image";
import { cn } from "@/lib/utils";

interface Props {
  src: string;
  alt: string;
  /** width / height */
  aspect?: number;
  sizes?: string;
  priority?: boolean;
  /** Tiny base64 preview shown while the image loads. */
  blurDataURL?: string;
  /** Serve the file as-is (used for community uploads, which are already optimised). */
  unoptimized?: boolean;
  className?: string;
  imgClassName?: string;
}

/** Renders an artwork at its true proportions, optimised by next/image. */
export function ArtImage({ src, alt, aspect, sizes = "50vw", priority, blurDataURL, unoptimized, className, imgClassName }: Props) {
  return (
    <div className={cn("relative w-full overflow-hidden bg-stone", className)} style={aspect ? { aspectRatio: aspect } : undefined}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        placeholder={blurDataURL ? "blur" : "empty"}
        blurDataURL={blurDataURL}
        unoptimized={unoptimized}
        className={cn("object-cover", imgClassName)}
      />
    </div>
  );
}
