"use client";

import { useRef, useState, type FormEvent } from "react";
import { Check, Flag, Loader2 } from "lucide-react";
import { reportReasons } from "@/lib/accounts";
import { sendJson } from "@/lib/api-client";
import { cn } from "@/lib/utils";

/** Lets any visitor report a community artwork as inappropriate. */
export function ReportButton({ id, title }: { id: number; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<string>("");
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState<{ kind: "idle" | "busy" } | { kind: "done" | "error"; message: string }>({ kind: "idle" });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!reason) {
      setStatus({ kind: "error", message: "Please choose a reason." });
      return;
    }
    setStatus({ kind: "busy" });
    const result = await sendJson(`/api/community/artworks/${id}/report`, "POST", { reason, details });
    setStatus(result.ok ? { kind: "done", message: result.message } : { kind: "error", message: result.errors?.reason ?? result.message });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex items-center gap-1.5 text-xs text-taupe underline-offset-4 hover:text-accent hover:underline"
      >
        <Flag className="size-3.5" strokeWidth={1.75} /> Report this artwork
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`report-${id}-title`}
        className="m-auto w-[min(92vw,30rem)] rounded-2xl bg-paper p-0 text-ink shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-sm"
      >
        {status.kind === "done" ? (
          <div className="p-6" role="status">
            <span className="grid size-10 place-items-center rounded-full bg-ink text-paper">
              <Check className="size-4" />
            </span>
            <p className="display mt-5 text-3xl">Thank you.</p>
            <p className="mt-2 text-sm leading-relaxed text-graphite">{status.message}</p>
            <div className="mt-6 flex justify-end">
              <button type="button" onClick={() => dialog.current?.close()} className="rounded-full bg-ink px-5 py-2.5 text-[13px] text-paper" autoFocus>
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="p-6">
            <p id={`report-${id}-title`} className="display text-3xl">
              Report this artwork
            </p>
            <p className="mt-2 text-sm text-graphite">
              Tell us what&apos;s wrong with <span className="italic">{title}</span>. Works reported by several visitors are hidden automatically.
            </p>
            <fieldset className="mt-5 space-y-2">
              <legend className="sr-only">Reason</legend>
              {reportReasons.map((r) => (
                <label
                  key={r}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-1",
                    reason === r ? "border-ink bg-canvas" : "border-ink/10 hover:border-ink/30",
                  )}
                >
                  <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-ink" />
                  {r}
                </label>
              ))}
            </fieldset>
            <label htmlFor={`report-${id}-details`} className="eyebrow mt-5 block">
              Details (optional)
            </label>
            <textarea
              id={`report-${id}-details`}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={3}
              maxLength={1000}
              className="mt-2 w-full rounded-xl border border-ink/15 bg-transparent p-3 text-sm focus:border-ink focus:outline-none"
            />
            {status.kind === "error" && (
              <p role="alert" className="mt-3 text-sm text-accent">
                {status.message}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => dialog.current?.close()} className="rounded-full border border-ink/15 px-5 py-2.5 text-[13px]">
                Cancel
              </button>
              <button
                type="submit"
                disabled={status.kind === "busy"}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[13px] text-paper disabled:opacity-60"
              >
                {status.kind === "busy" && <Loader2 className="size-3.5 animate-spin" />} Send report
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
