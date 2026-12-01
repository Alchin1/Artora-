import Image from "next/image";
import { cn } from "@/lib/utils";

interface Props {
  src: string;
  alt: string;
  /** width / height */
  aspect?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
}

/**
 * Renders an artwork at its true proportions. The demo images are SVGs,
 * which are served as-is (no optimisation pass needed).
 */
export function ArtImage({ src, alt, aspect, sizes = "50vw", priority, className, imgClassName }: Props) {
  return (
    <div className={cn("relative w-full overflow-hidden bg-stone", className)} style={aspect ? { aspectRatio: aspect } : undefined}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized
        className={cn("object-cover", imgClassName)}
      />
    </div>
  );
}
