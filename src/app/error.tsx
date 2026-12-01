"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

/** Shown when a page fails to render; the site chrome stays in place. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <section className="container-page flex min-h-[70vh] flex-col items-center justify-center pt-24 text-center" role="alert">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="display mt-6 text-6xl md:text-7xl">
        A light went <em>out.</em>
      </h1>
      <p className="mt-5 max-w-md text-graphite">
        This part of the gallery didn&apos;t load properly. Trying again usually fixes it.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-[13px] text-paper hover:bg-graphite"
        >
          <RotateCcw className="size-3.5" /> Try again
        </button>
        <Link href="/" className="rounded-full border border-ink/20 px-6 py-3.5 text-[13px] hover:bg-ink hover:text-paper">
          Return home
        </Link>
      </div>
      {digest && <p className="mt-8 text-xs text-taupe">Reference: {digest}</p>}
    </section>
  );
}
