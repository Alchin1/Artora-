"use client";

import { useSyncExternalStore } from "react";

export interface ClientSession {
  displayName: string;
  isAdmin: boolean;
}

type State = { status: "loading" } | { status: "ready"; user: ClientSession | null };

let state: State = { status: "loading" };
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Fetches who is signed in. Pages stay static; the session is read in the browser. */
export function refreshSession() {
  inflight = fetch("/api/auth/session", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : { user: null }))
    .catch(() => ({ user: null }))
    .then((data: { user: ClientSession | null }) => {
      state = { status: "ready", user: data.user };
      emit();
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (state.status === "loading" && !inflight) void refreshSession();
  return () => {
    listeners.delete(listener);
  };
}

const loading: State = { status: "loading" };

export function useSession(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => loading,
  );
}

/** Ends the session and updates every component that shows it. */
export async function signOut() {
  await fetch("/api/auth/sign-out", { method: "POST" }).catch(() => {});
  state = { status: "ready", user: null };
  emit();
}
