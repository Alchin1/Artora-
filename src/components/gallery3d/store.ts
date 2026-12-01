import { useSyncExternalStore } from "react";

export type Lighting = "gallery" | "daylight" | "evening";

export interface GalleryState {
  /** Fraction of the first room's textures loaded. */
  progress: number;
  ready: boolean;
  mode: "walk" | "inspect";
  /** Whether the mouse pointer is captured for first-person look. */
  locked: boolean;
  room: number;
  hovered: string | null;
  selected: string | null;
  zoom: number;
  lighting: Lighting;
  showMap: boolean;
  fading: boolean;
  error: string | null;
  /** Visitor position on the floor plan, sampled for the mini-map. */
  player: { x: number; z: number; yaw: number };
  /** Commands from the HUD that the scene consumes on its next frame. */
  pendingRoom: number | null;
  pendingFocus: string | null;
  exitRequested: boolean;
}

const initial: GalleryState = {
  progress: 0,
  ready: false,
  mode: "walk",
  locked: false,
  room: 0,
  hovered: null,
  selected: null,
  zoom: 1,
  lighting: "gallery",
  showMap: true,
  fading: false,
  error: null,
  player: { x: 0, z: 0, yaw: 0 },
  pendingRoom: null,
  pendingFocus: null,
  exitRequested: false,
};

/**
 * A tiny external store shared by the WebGL scene (which reads it
 * every frame without re-rendering) and the DOM overlay.
 */
export function createGalleryStore(overrides: Partial<GalleryState> = {}) {
  let state: GalleryState = { ...initial, ...overrides };
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(patch: Partial<GalleryState> | ((s: GalleryState) => Partial<GalleryState>)) {
      const next = typeof patch === "function" ? patch(state) : patch;
      let changed = false;
      for (const key in next) {
        if (state[key as keyof GalleryState] !== next[key as keyof GalleryState]) {
          changed = true;
          break;
        }
      }
      if (!changed) return;
      state = { ...state, ...next };
      listeners.forEach((l) => l());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export type GalleryStore = ReturnType<typeof createGalleryStore>;

export function useGalleryState<T>(store: GalleryStore, selector: (s: GalleryState) => T): T {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.get()),
    () => selector(store.get()),
  );
}

/** Mutable input shared between the touch joystick and the controls. */
export interface InputState {
  moveX: number;
  moveY: number;
}
