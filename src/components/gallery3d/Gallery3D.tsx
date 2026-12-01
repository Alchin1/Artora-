"use client";

import { Component, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { AdaptiveDpr, PerformanceMonitor } from "@react-three/drei";
import { AlertTriangle, X } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { Scene, toneMapping } from "./Scene";
import { ExhibitionContext, getMuseumPlan, planExhibition, type Exhibition } from "./exhibition";
import { Overlay } from "./Overlay";
import { Joystick } from "./Joystick";
import { createGalleryStore, useGalleryState, type InputState, type Lighting } from "./store";

interface Props {
  startRoom: number;
  startArtwork: string | null;
  onFallback: (reason: string) => void;
  /** Defaults to the museum collection. */
  exhibition?: Exhibition;
}

/** Catches errors thrown while building the WebGL scene. */
class SceneBoundary extends Component<{ onError: (message: string) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError(error.message);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const noop = () => () => {};
function subscribeCoarse(cb: () => void) {
  const mq = window.matchMedia("(pointer: coarse)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

const helpRows: [string, string][] = [
  ["W A S D / arrows", "Walk"],
  ["Mouse (after clicking) / drag", "Look around"],
  ["Shift", "Walk faster"],
  ["Click a painting", "Step closer and zoom"],
  ["Scroll · + / −", "Zoom while viewing"],
  ["← →", "Next work while viewing"],
  ["1 – 9", "Jump to a room"],
  ["L · M · F", "Lighting · floor plan · fullscreen"],
  ["Esc", "Release mouse / stop viewing"],
];

export default function Gallery3D({ startRoom, startArtwork, onFallback, exhibition }: Props) {
  const plan = useMemo(() => (exhibition ? planExhibition(exhibition) : getMuseumPlan()), [exhibition]);
  // The floor plan starts hidden on small touch screens, where space is tight.
  const store = useMemo(
    () => createGalleryStore({ room: startRoom, showMap: !window.matchMedia("(pointer: coarse) and (max-width: 767px)").matches }),
    [startRoom],
  );
  const input = useRef<InputState>({ moveX: 0, moveY: 0 });
  const container = useRef<HTMLDivElement>(null);
  const canvasEl = useRef<HTMLCanvasElement | null>(null);
  const reduced = useReducedMotion() ?? false;
  const touch = useSyncExternalStore(subscribeCoarse, () => window.matchMedia("(pointer: coarse)").matches, () => false);
  const canFullscreen = useSyncExternalStore(noop, () => Boolean(document.fullscreenEnabled), () => false);
  const [fullscreen, setFullscreen] = useState(false);
  const walking = useGalleryState(store, (s) => s.mode === "walk");
  const [showHelp, setShowHelp] = useState(false);
  const [dpr, setDpr] = useState(1.5);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const onFs = () => setFullscreen(document.fullscreenElement === container.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await container.current?.requestFullscreen();
    } catch {
      // Some browsers refuse fullscreen without a direct gesture; ignore.
    }
  }, []);

  const requestLock = useCallback(async () => {
    const el = canvasEl.current;
    if (!el) return;
    try {
      // requestPointerLock returns a promise in modern browsers.
      await el.requestPointerLock();
    } catch {
      // Lock refused (e.g. iframe or permission) — drag-to-look still works.
    }
  }, []);

  // Global shortcuts that belong to the shell rather than the scene.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "f" && canFullscreen) toggleFullscreen();
      else if (k === "h" || k === "?") setShowHelp((v) => !v);
      else if (k === "m") store.set((s) => ({ showMap: !s.showMap }));
      else if (k === "l") {
        const order: Lighting[] = ["gallery", "daylight", "evening"];
        store.set((s) => ({ lighting: order[(order.indexOf(s.lighting) + 1) % order.length] }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canFullscreen, toggleFullscreen, store]);

  return (
    <div
      ref={container}
      className="relative h-[calc(100svh-4rem)] min-h-[480px] w-full scroll-mt-16 overflow-hidden bg-ink md:h-[calc(100svh-5rem)] md:scroll-mt-20"
      role="region"
      aria-label="3D exhibition. Use W A S D or the arrow keys to walk, the mouse to look, and click a painting to view it. A text-based gallery view is also available."
    >
      <SceneBoundary onError={(m) => onFallback(m)}>
        <Canvas
          dpr={dpr}
          gl={{ antialias: true, powerPreference: "high-performance", toneMapping }}
          camera={{ fov: 62, near: 0.05, far: 60, position: [0, 1.6, -1.6] }}
          onCreated={({ gl, scene, camera }) => {
            canvasEl.current = gl.domElement;
            if (process.env.NODE_ENV === "development") {
              // Handy for debugging the scene from the browser console.
              Object.assign(window, { __artora: { scene, camera, store } });
            }
            gl.domElement.setAttribute("tabindex", "0");
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setContextLost(true);
            });
            gl.domElement.addEventListener("webglcontextrestored", () => setContextLost(false));
          }}
          className="touch-none"
        >
          <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} />
          <AdaptiveDpr pixelated={false} />
          {/* Provided again inside the Canvas, which renders in its own React root. */}
          <ExhibitionContext.Provider value={plan}>
            <Scene store={store} input={input} reduced={reduced} startRoom={startRoom} startArtwork={startArtwork} />
          </ExhibitionContext.Provider>
        </Canvas>
      </SceneBoundary>

      <ExhibitionContext.Provider value={plan}>
      <Overlay
        store={store}
        touch={touch}
        fullscreen={fullscreen}
        canFullscreen={canFullscreen}
        onToggleFullscreen={toggleFullscreen}
        onRequestLock={requestLock}
        showHelp={showHelp}
        onToggleHelp={() => setShowHelp((v) => !v)}
      />
      </ExhibitionContext.Provider>

      {touch && walking && (
        <div className="pointer-events-none absolute bottom-6 left-6 z-20">
          <Joystick input={input} />
          <p className="mt-2 text-center text-[11px] text-paper/80">Drag to walk</p>
        </div>
      )}

      {showHelp && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-ink/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Controls">
          <div className="w-full max-w-md rounded-2xl bg-paper p-6 text-ink shadow-2xl">
            <div className="flex items-center justify-between">
              <p className="display text-3xl">How to explore</p>
              <button type="button" onClick={() => setShowHelp(false)} className="grid size-9 place-items-center rounded-full hover:bg-stone" aria-label="Close help" autoFocus>
                <X className="size-4" />
              </button>
            </div>
            {touch ? (
              <ul className="mt-5 space-y-2 text-sm text-graphite">
                <li>Use the joystick to walk.</li>
                <li>Drag anywhere else to look around.</li>
                <li>Tap a painting to step closer; zoom and pan controls appear beside it.</li>
                <li>Tap a room number on the floor plan to travel there.</li>
              </ul>
            ) : (
              <dl className="mt-5 grid grid-cols-[1fr_auto] gap-x-6 gap-y-2.5 text-sm">
                {helpRows.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-graphite">{v}</dt>
                    <dd className="text-right font-medium">{k}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-40 grid place-items-center bg-ink/80 p-6 text-center text-paper" role="alert">
          <div>
            <AlertTriangle className="mx-auto size-6" />
            <p className="mt-3 font-serif text-2xl">The graphics context was lost.</p>
            <p className="mt-2 text-sm text-paper/70">This can happen when the device is low on memory.</p>
            <div className="mt-5 flex justify-center gap-3">
              <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-paper px-5 py-2.5 text-[13px] text-ink">
                Reload
              </button>
              <button type="button" onClick={() => onFallback("context lost")} className="rounded-full border border-paper/40 px-5 py-2.5 text-[13px]">
                Use the 2D gallery
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
