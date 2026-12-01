"use client";

import Link from "next/link";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import type { Artwork } from "@/lib/types";
import { ArtImage } from "@/components/ui/ArtImage";

/** Three framed works floating at different depths, drifting apart on scroll. */
export function HeroArt({ works }: { works: [Artwork, Artwork, Artwork] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -120]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 60]);
  const y3 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -40]);

  const [main, left, right] = works;
  const enter = (delay: number) => ({
    initial: { opacity: 0, y: 40, scale: 0.97 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: { duration: 1.4, delay, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <div ref={ref} className="relative mx-auto aspect-[5/6] w-full max-w-[560px] lg:max-w-none">
      <motion.div style={{ y: y2 }} className="absolute left-0 top-[14%] z-10 w-[38%]">
        <motion.div {...enter(0.35)}>
          <Link href={`/artworks/${left.id}`} className="frame-light block transition-transform duration-700 hover:-translate-y-1">
            <ArtImage src={left.image} alt={left.altText} blurDataURL={left.blurDataURL} aspect={left.aspect} sizes="20vw" priority />
          </Link>
        </motion.div>
      </motion.div>

      <motion.div style={{ y: y1 }} className="absolute left-[24%] top-[4%] z-20 w-[52%]">
        <motion.div {...enter(0.15)}>
          <Link href={`/artworks/${main.id}`} className="frame block transition-transform duration-700 hover:-translate-y-1">
            <ArtImage src={main.image} alt={main.altText} blurDataURL={main.blurDataURL} aspect={main.aspect} sizes="30vw" priority />
          </Link>
          <p className="mt-5 text-center text-[11px] uppercase tracking-[0.2em] text-taupe">
            {main.shortTitle} · {main.dateDisplay}
          </p>
        </motion.div>
      </motion.div>

      <motion.div style={{ y: y3 }} className="absolute bottom-[6%] right-0 z-30 w-[36%]">
        <motion.div {...enter(0.55)}>
          <Link href={`/artworks/${right.id}`} className="frame-light block transition-transform duration-700 hover:-translate-y-1">
            <ArtImage src={right.image} alt={right.altText} blurDataURL={right.blurDataURL} aspect={right.aspect} sizes="20vw" priority />
          </Link>
        </motion.div>
      </motion.div>

      {/* Soft spotlight on the wall */}
      <div className="pointer-events-none absolute inset-[-10%] -z-10 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.9),transparent)]" />
    </div>
  );
}
