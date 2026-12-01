"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { sendJson } from "@/lib/api-client";

/** Approve / reject controls for an administrator. */
export function ReviewActions({ id, status }: { id: number; status: "pending" | "approved" | "rejected" }) {
  const router = useRouter();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function review(decision: "approve" | "reject") {
    setBusy(decision);
    setError(null);
    const result = await sendJson(`/api/admin/artworks/${id}`, "POST", decision === "approve" ? { decision } : { decision, note });
    setBusy(null);
    if (!result.ok) {
      setError(result.errors?.note ?? result.message);
      return;
    }
    setRejecting(false);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {status !== "approved" && (
          <button
            type="button"
            onClick={() => review("approve")}
            disabled={!!busy}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs text-paper hover:bg-graphite disabled:opacity-60"
          >
            {busy === "approve" ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} Approve &amp; publish
          </button>
        )}
        {status !== "rejected" && !rejecting && (
          <button
            type="button"
            onClick={() => setRejecting(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-4 py-2 text-xs hover:border-accent hover:text-accent"
          >
            <X className="size-3.5" /> {status === "approved" ? "Unpublish" : "Reject"}
          </button>
        )}
      </div>
      {rejecting && (
        <div className="space-y-2">
          <label htmlFor={`note-${id}`} className="eyebrow">
            Note to the artist
          </label>
          <textarea
            id={`note-${id}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            maxLength={500}
            placeholder="e.g. Please upload a sharper photograph of the work."
            className="w-full rounded-xl border border-ink/15 bg-transparent p-3 text-sm focus:border-ink focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => review("reject")}
              disabled={!!busy}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs text-paper disabled:opacity-60"
            >
              {busy === "reject" && <Loader2 className="size-3.5 animate-spin" />} Confirm
            </button>
            <button type="button" onClick={() => setRejecting(false)} className="rounded-full border border-ink/15 px-4 py-2 text-xs">
              Cancel
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-accent">
          {error}
        </p>
      )}
    </div>
  );
}
