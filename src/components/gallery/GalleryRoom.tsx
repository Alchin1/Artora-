"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "framer-motion";
import type { Artwork } from "@/lib/types";
import { getArtist } from "@/lib/data";
import { parseDimensions } from "@/lib/dimensions";
import { cn } from "@/lib/utils";

interface Props {
  works: Artwork[];
  wall: string;
  active: number;
  onActiveChange: (index: number) => void;
  onOpen: (artwork: Artwork) => void;
  className?: string;
  /** Hide wall labels (used for the compact homepage preview). */
  compact?: boolean;
}

const EYE_LINE = 0.46; // vertical centre of hung works, as a fraction of wall height
const WALL = 0.76; // wall height as a fraction of the room

/**
 * A simplified, CSS-3D gallery room. Works hang at their true relative
 * scale along one long wall; the "camera" glides to the active work.
 */
export function GalleryRoom({ works, wall, active, onActiveChange, onOpen, className, compact }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1200, h: 640 });
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Lay the works out along the wall at a shared cm → px scale.
  const layout = useMemo(() => {
    const wallH = size.h * WALL;
    const pxPerCm = (wallH * 0.62) / 180; // a 180 cm work fills ~62% of the wall height
    const gap = compact ? Math.max(size.w * 0.12, 90) : Math.max(size.w * 0.16, 240);
    const items: { left: number; width: number; height: number; isSculpture: boolean }[] = [];
    for (const w of works) {
      const prev = items.at(-1);
      const left = prev ? prev.left + prev.width + gap : 0;
      const dims = parseDimensions(w.dimensions, w.aspect);
      const isSculpture = w.art.style === "form";
      const height = Math.min(dims.height * pxPerCm * (isSculpture ? 1.4 : 1), wallH * 0.66);
      items.push({ left, width: height * w.aspect, height, isSculpture });
    }
    return items;
  }, [works, size, compact]);

  const current = layout[active] ?? layout[0];
  const cameraX = current ? size.w / 2 - (current.left + current.width / 2) : 0;

  // Gentle pointer parallax for a sense of standing in the room.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotY = useSpring(useTransform(px, [-0.5, 0.5], [2.2, -2.2]), { stiffness: 60, damping: 20 });
  const rotX = useSpring(useTransform(py, [-0.5, 0.5], [-1.2, 1.2]), { stiffness: 60, damping: 20 });

  function onPointerMove(e: React.PointerEvent) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  }

  return (
    <div
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={() => {
        px.set(0);
        py.set(0);
      }}
      className={cn("relative select-none overflow-hidden [perspective:1400px]", className)}
      style={{ background: wall }}
    >
      <motion.div style={{ rotateY: rotY, rotateX: rotX }} className="absolute inset-[-3%] [transform-style:preserve-3d]">
        {/* Back wall: ceiling shade, wall wash and skirting */}
        <div
          className="absolute inset-x-0 top-0"
          style={{
            height: `${WALL * 100}%`,
            background: `linear-gradient(180deg, rgb(0 0 0 / 0.10) 0%, rgb(0 0 0 / 0.02) 14%, transparent 30%, transparent 85%, rgb(0 0 0 / 0.05) 100%), ${wall}`,
          }}
        >
          <div className="absolute inset-x-0 top-[5%] h-px bg-ink/15" />
          <div className="absolute inset-x-0 bottom-0 h-[1.4%] bg-[#d9d3c8] shadow-[0_-1px_0_rgb(0_0_0/0.06)]" />
        </div>

        {/* Floor: polished concrete with boards converging on the vanishing point */}
        <div
          className="absolute inset-x-0 bottom-0 overflow-hidden"
          style={{
            top: `${WALL * 100}%`,
            background: "linear-gradient(180deg, #cfc7ba 0%, #bfb6a7 55%, #aea493 100%)",
          }}
        >
          <svg className="absolute inset-0 size-full opacity-25" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden>
            {Array.from({ length: 17 }, (_, i) => {
              const x = -60 + i * 13.75;
              return <line key={i} x1={50 + (x - 50) * 0.35} y1="0" x2={x} y2="100" stroke="#6f6658" strokeWidth="0.15" />;
            })}
          </svg>
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent" />
        </div>

        {/* The hang — moves as the camera walks along the wall */}
        <motion.div
          className="absolute inset-y-0 left-0"
          initial={false}
          animate={{ x: cameraX }}
          transition={reduce ? { duration: 0 } : { duration: 1.1, ease: [0.65, 0, 0.35, 1] }}
        >
          {works.map((w, i) => {
            const l = layout[i];
            if (!l) return null;
            const wallH = size.h * WALL;
            const isActive = i === active;
            const top = l.isSculpture ? wallH - l.height + wallH * 0.03 : wallH * EYE_LINE - l.height / 2;
            const artist = getArtist(w.artistId);
            return (
              <div key={w.id} className="absolute top-0" style={{ left: l.left, width: l.width }}>
                {/* Spotlight cone from the ceiling track */}
                <div
                  className="pointer-events-none absolute transition-opacity duration-1000"
                  style={{
                    left: -l.width * 0.45,
                    width: l.width * 1.9,
                    top: wallH * 0.05,
                    height: wallH * 0.95,
                    background: "radial-gradient(ellipse 50% 55% at 50% 45%, rgb(255 250 240 / 0.85), transparent 70%)",
                    opacity: isActive ? 1 : 0.45,
                  }}
                />
                <div className="absolute left-1/2 h-2.5 w-5 -translate-x-1/2 rounded-b-full bg-ink/70" style={{ top: wallH * 0.05 }} />

                <button
                  type="button"
                  onClick={() => (isActive ? onOpen(w) : onActiveChange(i))}
                  aria-label={isActive ? `View details of ${w.title}` : `Walk to ${w.title}`}
                  className="group absolute left-0 block w-full cursor-pointer focus-visible:outline-offset-8"
                  style={{ top, height: l.height }}
                >
                  {l.isSculpture ? (
                    <Sculpture artwork={w} />
                  ) : (
                    <div
                      className={cn(
                        "frame size-full transition-transform duration-700 ease-gallery",
                        isActive && "group-hover:scale-[1.02]",
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- SVG art inside a CSS 3D scene */}
                      <img src={w.image} alt={w.title} draggable={false} className="size-full object-cover" />
                    </div>
                  )}
                </button>

                {!compact && (
                  <div
                    className="absolute w-44 text-left transition-opacity duration-700"
                    style={{
                      left: l.width + 28,
                      top: l.isSculpture ? wallH * 0.48 : wallH * EYE_LINE + l.height / 2 - 70,
                      opacity: isActive ? 1 : 0,
                    }}
                    aria-hidden={!isActive}
                  >
                    <div className="bg-[#fbf9f5] p-3 shadow-[0_8px_20px_-12px_rgb(0_0_0/0.35)]">
                      <p className="font-serif text-[15px] italic leading-tight">{w.title}</p>
                      <p className="mt-1 text-[10px] text-graphite">
                        {artist?.name}, {w.year}
                      </p>
                      <p className="mt-0.5 text-[10px] text-taupe">{w.medium}</p>
                    </div>
                  </div>
                )}

                {/* Floor shadow / reflection */}
                <div
                  className="pointer-events-none absolute rounded-[50%] bg-black/15 blur-xl"
                  style={{ left: l.width * 0.05, width: l.width * 0.9, height: 18, top: wallH + 8 }}
                />
              </div>
            );
          })}
        </motion.div>

        {/* Side walls frame the room */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-[7%] bg-gradient-to-r from-black/10 to-transparent"
          style={{ clipPath: "polygon(0 0, 100% 6%, 100% 94%, 0 100%)" }}
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-[7%] bg-gradient-to-l from-black/10 to-transparent"
          style={{ clipPath: "polygon(0 6%, 100% 0, 100% 100%, 0 94%)" }}
        />
      </motion.div>

      {/* Ambient vignette */}
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_120px_rgb(0_0_0/0.12)]" />
    </div>
  );
}

/** Bronze works stand on a plinth instead of hanging in a frame. */
function Sculpture({ artwork }: { artwork: Artwork }) {
  return (
    <div className="flex size-full flex-col items-center">
      <div className="relative w-[78%] flex-1 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG art inside a CSS 3D scene */}
        <img
          src={artwork.image}
          alt={artwork.title}
          draggable={false}
          className="absolute inset-x-0 top-0 h-[125%] w-full object-cover object-top mix-blend-multiply [mask-image:radial-gradient(ellipse_48%_42%_at_50%_42%,black_70%,transparent_100%)]"
        />
      </div>
      <div className="h-[34%] w-[82%] bg-gradient-to-r from-[#f2efe9] via-[#fbfaf7] to-[#e2ddd4] shadow-[0_20px_30px_-18px_rgb(0_0_0/0.4)]" />
    </div>
  );
}
