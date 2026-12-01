"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useInView } from "framer-motion";
import type { Artwork } from "@/lib/types";
import { GalleryRoom } from "@/components/gallery/GalleryRoom";

/** A self-guided glimpse of the virtual gallery that slowly walks the wall. */
export function GalleryPreview({ works, wall }: { works: Artwork[]; wall: string }) {
  const [active, setActive] = useState(1);
  const [paused, setPaused] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-20%" });
  const router = useRouter();

  useEffect(() => {
    if (!inView || paused) return;
    const id = setInterval(() => setActive((i) => (i + 1) % works.length), 3800);
    return () => clearInterval(id);
  }, [inView, paused, works.length]);

  return (
    <div ref={ref} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <GalleryRoom
        works={works}
        wall={wall}
        active={active}
        onActiveChange={setActive}
        onOpen={(a) => router.push(`/artworks/${a.id}`)}
        className="h-[52vh] min-h-[360px] max-h-[620px] w-full"
        compact
      />
    </div>
  );
}
