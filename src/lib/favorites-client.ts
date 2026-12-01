"use client";

import { useEffect, useSyncExternalStore } from "react";
import { sendJson } from "./api-client";
import { useSession } from "./session-client";

/**
 * The signed-in member's saved artworks, shared by every heart button on
 * the page (and, through a BroadcastChannel, by other open tabs) so a work's
 * saved state is the same everywhere. Pages stay static: the list is read
 * in the browser, like the session.
 */

interface State {
  /** The session snapshot the list was loaded for. */
  loadedFor: unknown;
  status: "idle" | "loading" | "ready";
  refs: ReadonlySet<string>;
}

let state: State = { loadedFor: null, status: "idle", refs: new Set() };
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

type Message = { ref: string; saved: boolean };
const channel = typeof window !== "undefined" && "BroadcastChannel" in window ? new BroadcastChannel("artora-favorites") : null;
channel?.addEventListener("message", (e: MessageEvent<Message>) => {
  if (state.status === "ready" && typeof e.data?.ref === "string") apply(e.data.ref, e.data.saved);
});

function apply(ref: string, saved: boolean) {
  if (state.refs.has(ref) === saved) return;
  const refs = new Set(state.refs);
  if (saved) refs.add(ref);
  else refs.delete(ref);
  set({ refs });
}

async function load(session: unknown) {
  set({ loadedFor: session, status: "loading" });
  try {
    const res = await fetch("/api/favorites", { cache: "no-store" });
    const data = (await res.json()) as { refs?: string[] };
    if (state.loadedFor === session) set({ status: "ready", refs: new Set(data.refs ?? []) });
  } catch {
    if (state.loadedFor === session) set({ status: "idle", loadedFor: null });
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const empty: State = { loadedFor: null, status: "idle", refs: new Set() };

export type ToggleResult = { ok: true; saved: boolean } | { ok: false; signIn?: boolean; message: string };

/** Saves or removes a work, updating every button at once and rolling back on failure. */
export async function toggleFavorite(ref: string): Promise<ToggleResult> {
  const saved = !state.refs.has(ref);
  apply(ref, saved);
  const result = await sendJson("/api/favorites", saved ? "POST" : "DELETE", { ref });
  if (!result.ok) {
    apply(ref, !saved);
    if (result.status === 401) return { ok: false, signIn: true, message: result.message };
    return { ok: false, message: result.message };
  }
  channel?.postMessage({ ref, saved } satisfies Message);
  return { ok: true, saved };
}

export interface Favorites {
  /** "anonymous" when nobody is signed in. */
  status: "loading" | "anonymous" | "ready";
  refs: ReadonlySet<string>;
}

export function useFavorites(): Favorites {
  const session = useSession();
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => empty,
  );
  const signedIn = session.status === "ready" && !!session.user;

  useEffect(() => {
    if (signedIn && state.loadedFor !== session) void load(session);
    if (session.status === "ready" && !session.user && state.loadedFor !== null) set({ ...empty });
  }, [session, signedIn]);

  if (session.status === "loading") return { status: "loading", refs: empty.refs };
  if (!signedIn) return { status: "anonymous", refs: empty.refs };
  if (s.status !== "ready" || s.loadedFor !== session) return { status: "loading", refs: s.refs };
  return { status: "ready", refs: s.refs };
}
