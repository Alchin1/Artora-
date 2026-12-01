"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { sendJson } from "@/lib/api-client";

/** Delete with an accessible confirmation dialog. */
export function DeleteArtworkButton({ id, title, redirectTo }: { id: number; title: string; redirectTo?: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const d = dialog.current;
    const onClose = () => setError(null);
    d?.addEventListener("close", onClose);
    return () => d?.removeEventListener("close", onClose);
  }, []);

  async function confirm() {
    setBusy(true);
    const result = await sendJson(`/api/community/artworks/${id}`, "DELETE");
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    dialog.current?.close();
    if (redirectTo) router.push(redirectTo);
    else router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-3.5 py-2 text-xs text-graphite transition-colors hover:border-accent hover:text-accent"
      >
        <Trash2 className="size-3.5" /> Delete
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`delete-${id}-title`}
        className="m-auto w-[min(92vw,28rem)] rounded-2xl bg-paper p-0 text-ink shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-sm"
      >
        <div className="p-6">
          <p id={`delete-${id}-title`} className="display text-3xl">
            Delete this artwork?
          </p>
          <p className="mt-3 text-sm leading-relaxed text-graphite">
            <span className="italic">{title}</span> and its image will be permanently removed{" "}
            from Artora, including the Community Gallery. This can&apos;t be undone.
          </p>
          {error && (
            <p role="alert" className="mt-4 text-sm text-accent">
              {error}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-full border border-ink/15 px-5 py-2.5 text-[13px]" autoFocus>
              Keep it
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-[13px] text-paper disabled:opacity-60"
            >
              {busy && <Loader2 className="size-3.5 animate-spin" />} Delete permanently
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
