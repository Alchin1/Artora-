"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Expand,
  HelpCircle,
  Lamp,
  Loader2,
  Map as MapIcon,
  Minimize,
  Minus,
  Moon,
  MousePointer2,
  Plus,
  RotateCcw,
  Sun,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DOOR_W, DOOR_X, ROOM_D, ROOM_W } from "./layout";
import { useExhibition } from "./exhibition";
import { useGalleryState, type GalleryStore, type Lighting } from "./store";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";

const lightingCycle: Lighting[] = ["gallery", "daylight", "evening"];
const lightingIcon = { gallery: Lamp, daylight: Sun, evening: Moon };
const lightingLabel = { gallery: "Gallery lighting", daylight: "Daylight", evening: "Evening" };

interface Props {
  store: GalleryStore;
  touch: boolean;
  fullscreen: boolean;
  canFullscreen: boolean;
  onToggleFullscreen: () => void;
  onRequestLock: () => void;
  showHelp: boolean;
  onToggleHelp: () => void;
}

function IconButton({ label, onClick, children, pressed }: { label: string; onClick: () => void; children: React.ReactNode; pressed?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={cn(
        "pointer-events-auto grid size-11 place-items-center rounded-full border backdrop-blur-md transition-colors",
        pressed ? "border-paper bg-paper text-ink" : "border-paper/25 bg-ink/45 text-paper hover:bg-ink/70",
      )}
    >
      {children}
    </button>
  );
}

export function Overlay({ store, touch, fullscreen, canFullscreen, onToggleFullscreen, onRequestLock, showHelp, onToggleHelp }: Props) {
  const room = useGalleryState(store, (s) => s.room);
  const mode = useGalleryState(store, (s) => s.mode);
  const locked = useGalleryState(store, (s) => s.locked);
  const hovered = useGalleryState(store, (s) => s.hovered);
  const selected = useGalleryState(store, (s) => s.selected);
  const zoom = useGalleryState(store, (s) => s.zoom);
  const lighting = useGalleryState(store, (s) => s.lighting);
  const showMap = useGalleryState(store, (s) => s.showMap);
  const fading = useGalleryState(store, (s) => s.fading);
  const ready = useGalleryState(store, (s) => s.ready);
  const progress = useGalleryState(store, (s) => s.progress);

  const { rooms, byId, artistName, detailHref } = useExhibition();
  const info = rooms[room].collection;
  const LightIcon = lightingIcon[lighting];
  const hoveredArt = hovered ? byId.get(hovered) : null;
  const selectedArt = selected ? byId.get(selected) : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none text-paper">
      {/* Screen-reader announcements */}
      <p className="sr-only" aria-live="polite">
        {selectedArt
          ? `Viewing ${selectedArt.shortTitle} by ${artistName(selectedArt.artistId)}`
          : `${info.subtitle}, ${info.title}`}
      </p>

      {/* Room title */}
      <AnimatePresence mode="wait">
        <motion.div
          key={room}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.5 }}
          className="absolute left-4 top-4 max-w-[calc(100%-15.5rem)] rounded-2xl bg-ink/45 px-3 py-2 backdrop-blur-md md:left-6 md:top-6 md:max-w-[50%] md:px-4 md:py-3"
        >
          <p className="text-[10px] uppercase tracking-[0.2em] text-paper/70">{info.subtitle}</p>
          <p className="font-serif text-lg leading-tight md:text-3xl">{info.title}</p>
        </motion.div>
      </AnimatePresence>

      {/* Toolbar */}
      <div className="absolute right-4 top-4 flex gap-2 md:right-6 md:top-6">
        <IconButton
          label={`Lighting: ${lightingLabel[lighting]} (L)`}
          onClick={() => store.set({ lighting: lightingCycle[(lightingCycle.indexOf(lighting) + 1) % lightingCycle.length] })}
        >
          <LightIcon className="size-4" />
        </IconButton>
        <IconButton label="Floor plan (M)" pressed={showMap} onClick={() => store.set({ showMap: !showMap })}>
          <MapIcon className="size-4" />
        </IconButton>
        <IconButton label="Controls help (H)" pressed={showHelp} onClick={onToggleHelp}>
          <HelpCircle className="size-4" />
        </IconButton>
        {canFullscreen && (
          <IconButton label={fullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"} onClick={onToggleFullscreen}>
            {fullscreen ? <Minimize className="size-4" /> : <Expand className="size-4" />}
          </IconButton>
        )}
      </div>

      {/* Crosshair while the pointer is locked */}
      {locked && mode === "walk" && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className={cn("size-2 rounded-full border transition-all", hoveredArt ? "scale-150 border-paper bg-paper" : "border-paper/80")} />
          {hoveredArt && (
            <p className="absolute left-1/2 top-5 w-64 -translate-x-1/2 rounded-full bg-ink/60 px-3 py-1.5 text-center text-xs backdrop-blur">
              Click to view · <span className="italic">{hoveredArt.shortTitle}</span>
            </p>
          )}
        </div>
      )}

      {/* Start / paused prompt (desktop) */}
      <AnimatePresence>
        {ready && !touch && !locked && mode === "walk" && !showHelp && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3"
          >
            <button
              type="button"
              onClick={onRequestLock}
              className="pointer-events-auto flex items-center gap-2 rounded-full bg-paper px-6 py-3.5 text-[13px] text-ink shadow-xl transition hover:bg-white"
            >
              <MousePointer2 className="size-4" /> Click to walk with mouse &amp; WASD
            </button>
            <p className="rounded-full bg-ink/45 px-4 py-1.5 text-[11px] text-paper/85 backdrop-blur">
              Or drag to look around and click a painting · Esc releases the mouse
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floor plan */}
      {showMap && mode === "walk" && <MiniMap store={store} touch={touch} />}

      {/* Inspect panel */}
      <AnimatePresence>
        {selectedArt && mode === "inspect" && (
          <motion.aside
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto absolute inset-x-3 bottom-3 max-h-[46%] overflow-y-auto rounded-2xl bg-paper/95 p-5 text-ink shadow-2xl backdrop-blur md:inset-x-auto md:bottom-6 md:right-6 md:top-20 md:max-h-none md:w-[360px] md:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="eyebrow">{rooms[room].collection.title}</p>
              <button
                type="button"
                onClick={() => store.set({ exitRequested: true })}
                className="-mr-1 -mt-1 grid size-9 shrink-0 place-items-center rounded-full hover:bg-stone"
                aria-label="Back to walking (Esc)"
              >
                <X className="size-4" />
              </button>
            </div>
            <h3 className="display mt-2 text-3xl md:text-4xl">{selectedArt.shortTitle}</h3>
            <p className="mt-2 text-sm text-graphite">
              {artistName(selectedArt.artistId)}, {selectedArt.dateDisplay}
            </p>
            <dl className="mt-4 grid grid-cols-[88px_1fr] gap-y-2 border-t border-ink/10 pt-4 text-[13px]">
              <dt className="text-taupe">Medium</dt>
              <dd>{selectedArt.medium}</dd>
              <dt className="text-taupe">Size</dt>
              <dd>{selectedArt.dimensions}</dd>
            </dl>
            <p className="mt-4 line-clamp-5 text-[13px] leading-relaxed text-graphite md:line-clamp-[8]">{selectedArt.description}</p>

            <div className="mt-5 flex items-center gap-2">
              <span className="text-xs text-taupe">Zoom</span>
              <button type="button" onClick={() => store.set({ zoom: Math.max(1, zoom / 1.25) })} className="grid size-9 place-items-center rounded-full border border-ink/15 hover:bg-stone" aria-label="Zoom out (−)">
                <Minus className="size-3.5" />
              </button>
              <span className="w-10 text-center text-xs tabular-nums">{zoom.toFixed(1)}×</span>
              <button type="button" onClick={() => store.set({ zoom: Math.min(4, zoom * 1.25) })} className="grid size-9 place-items-center rounded-full border border-ink/15 hover:bg-stone" aria-label="Zoom in (+)">
                <Plus className="size-3.5" />
              </button>
              <button type="button" onClick={() => store.set({ zoom: 1 })} className="grid size-9 place-items-center rounded-full border border-ink/15 hover:bg-stone" aria-label="Reset zoom">
                <RotateCcw className="size-3.5" />
              </button>
            </div>
            <p className="mt-2 text-[11px] text-taupe">{touch ? "Drag to pan when zoomed." : "Scroll to zoom, drag to pan, ← → for the next work."}</p>

            <div className="mt-5 flex flex-wrap gap-2">
              <NeighbourButton store={store} dir={-1} />
              <NeighbourButton store={store} dir={1} />
              <FavoriteButton artRef={selectedArt.id} title={selectedArt.shortTitle} variant="compact" />
              <Link
                href={detailHref(selectedArt.id)}
                className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[12px] text-paper hover:bg-graphite"
              >
                Full details <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Loading */}
      <AnimatePresence>
        {!ready && (
          <motion.div
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="absolute inset-0 grid place-items-center bg-ink/60 backdrop-blur-sm"
            role="status"
          >
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="size-6 animate-spin" />
              <p className="font-serif text-2xl">Hanging the works…</p>
              <div className="h-px w-48 bg-paper/20">
                <div className="h-px bg-paper transition-all duration-300" style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
              <p className="text-xs tabular-nums text-paper/60">{Math.round(progress * 100)}%</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fade used for room-to-room transitions */}
      <div className={cn("absolute inset-0 bg-ink transition-opacity duration-300", fading ? "opacity-100" : "opacity-0")} />
    </div>
  );
}

function NeighbourButton({ store, dir }: { store: GalleryStore; dir: 1 | -1 }) {
  const { placements } = useExhibition();
  return (
    <button
      type="button"
      onClick={() => {
        const s = store.get();
        const inRoom = placements.filter((p) => p.room === s.room);
        const i = inRoom.findIndex((p) => p.artwork.id === s.selected);
        const next = inRoom[(i + dir + inRoom.length) % inRoom.length];
        if (next) store.set({ pendingFocus: next.artwork.id });
      }}
      className="grid size-10 place-items-center rounded-full border border-ink/15 hover:bg-stone"
      aria-label={dir < 0 ? "Previous work in this room" : "Next work in this room"}
    >
      {dir < 0 ? <ArrowLeft className="size-4" /> : <ArrowRight className="size-4" />}
    </button>
  );
}

/** Top-down plan of the rooms; click a room to travel there. */
function MiniMap({ store, touch }: { store: GalleryStore; touch: boolean }) {
  const { rooms, placements } = useExhibition();
  const player = useGalleryState(store, (s) => s.player);
  const current = useGalleryState(store, (s) => s.room);
  const scale = 7; // px per metre
  const W = ROOM_W * scale;
  const H = ROOM_D * scale * rooms.length;
  // Long exhibitions are drawn smaller so the plan never outgrows the screen.
  const maxHeight = touch ? 180 : 250;
  const width = Math.min(W * (touch ? 0.38 : 0.5), (maxHeight * (W + 8)) / (H + 8));
  // Room 0 at the bottom, the last room at the top.
  const toX = (x: number) => (x + ROOM_W / 2) * scale;
  const toY = (z: number) => H + z * scale;

  return (
    <nav
      aria-label="Gallery floor plan"
      className={cn(
        "pointer-events-auto absolute rounded-2xl bg-ink/45 p-3 backdrop-blur-md",
        touch ? "right-4 top-[4.5rem] p-2" : "bottom-6 left-6",
      )}
    >
      <svg width={width} viewBox={`-4 -4 ${W + 8} ${H + 8}`} className="block" aria-hidden>
        {rooms.map((r) => (
          <rect
            key={r.index}
            x={0}
            y={toY(r.zFront) - ROOM_D * scale}
            width={W}
            height={ROOM_D * scale}
            fill={r.index === current ? "rgba(247,244,238,0.28)" : "rgba(247,244,238,0.08)"}
            stroke="rgba(247,244,238,0.55)"
            strokeWidth={1.5}
            className="cursor-pointer"
            onClick={() => store.set({ pendingRoom: r.index })}
          />
        ))}
        {rooms.slice(0, -1).map((r) => (
          <line
            key={`d${r.index}`}
            x1={toX(DOOR_X - DOOR_W / 2)}
            x2={toX(DOOR_X + DOOR_W / 2)}
            y1={toY(r.zBack)}
            y2={toY(r.zBack)}
            stroke="#1c1a17"
            strokeWidth={3}
          />
        ))}
        {placements.map((p) => (
          <circle key={p.artwork.id} cx={toX(p.position[0])} cy={toY(p.position[2])} r={2.4} fill="#c99a62" />
        ))}
        <g transform={`translate(${toX(player.x)} ${toY(player.z)}) rotate(${(-player.yaw * 180) / Math.PI})`}>
          <path d="M0 -9 L5 4 L0 1 L-5 4 Z" fill="#f7f4ee" />
        </g>
      </svg>
      <ol className={cn("mt-2 gap-1", rooms.length > 5 ? "grid max-h-40 grid-cols-5 overflow-y-auto" : "flex justify-between")}>
        {rooms.map((r) => (
          <li key={r.index}>
            <button
              type="button"
              onClick={() => store.set({ pendingRoom: r.index })}
              aria-label={`Go to ${r.collection.subtitle}: ${r.collection.title}`}
              aria-current={r.index === current ? "true" : undefined}
              className={cn(
                "grid size-7 place-items-center rounded-full text-[11px] tabular-nums transition-colors",
                r.index === current ? "bg-paper text-ink" : "text-paper/80 hover:bg-paper/20",
              )}
            >
              {r.index + 1}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
