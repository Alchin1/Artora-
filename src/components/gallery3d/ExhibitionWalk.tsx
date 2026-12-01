"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import type { Exhibition } from "./exhibition";

const Gallery3D = dynamic(() => import("./Gallery3D"), {
  ssr: false,
  loading: () => <WalkLoading />,
});

export function WalkLoading({ label = "Opening the rooms…" }: { label?: string }) {
  return (
    <div className="grid h-[calc(100svh-4rem)] min-h-[480px] place-items-center bg-ink text-paper md:h-[calc(100svh-5rem)]" role="status">
      <div className="flex items-center gap-3 text-sm text-paper/80">
        <Loader2 className="size-4 animate-spin" /> {label}
      </div>
    </div>
  );
}

function detectWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}
const noop = () => () => {};

interface Props {
  exhibition: Exhibition;
  startRoom: number;
  startArtwork: string | null;
  loadingLabel: string;
  /** Where to send visitors whose device can't run the 3D rooms. */
  fallback: { href: string; label: string };
}

/** Any exhibition hung in the 3D engine, with a 2D fallback when WebGL is unavailable. */
export function ExhibitionWalk({ exhibition, startRoom, startArtwork, loadingLabel, fallback }: Props) {
  const webgl = useSyncExternalStore(noop, detectWebGL, () => null);
  const [failed, setFailed] = useState(false);

  if (webgl === null) return <WalkLoading label={loadingLabel} />;
  if (!webgl || failed) {
    return (
      <div className="container-page py-16">
        <p className="flex items-start gap-3 border border-ink/10 bg-canvas p-4 text-sm text-graphite" role="alert">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent" />
          <span>
            The 3D rooms can&apos;t run on this device.{" "}
            <Link href={fallback.href} className="underline underline-offset-4">
              {fallback.label}
            </Link>
            .
          </span>
        </p>
      </div>
    );
  }
  return <Gallery3D exhibition={exhibition} startRoom={startRoom} startArtwork={startArtwork} onFallback={() => setFailed(true)} />;
}
