"use client";

import { useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { contactSchema, contactTopics, fieldErrors, type FieldErrors } from "@/lib/forms";
import { postForm } from "@/lib/api-client";
import { getArtist, getArtwork } from "@/lib/data";
import { cn } from "@/lib/utils";

type Status = { kind: "idle" | "sending" } | { kind: "sent" | "failed"; message: string };

/** Contact form — validated in the browser and on the server, stored via POST /api/contact. */
export function ContactForm() {
  const params = useSearchParams();
  const linked = getArtwork(params.get("artwork") ?? "");
  const [artworkId, setArtworkId] = useState(linked?.id ?? "");
  const [topic, setTopic] = useState<(typeof contactTopics)[number]>(linked ? "About an artwork" : contactTopics[0]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const formRef = useRef<HTMLFormElement>(null);
  const artwork = artworkId ? getArtwork(artworkId) : undefined;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const payload = {
      topic,
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      message: String(form.get("message") ?? ""),
      artworkId,
      website: String(form.get("website") ?? ""),
    };
    const local = contactSchema.safeParse(payload);
    if (!local.success) {
      const found = fieldErrors(local.error);
      setErrors(found);
      // Move focus to the first invalid field for keyboard and screen-reader users.
      const first = ["name", "email", "message"].find((k) => found[k]);
      if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setErrors({});
    setStatus({ kind: "sending" });
    const result = await postForm("/api/contact", payload);
    if (result.ok) {
      setStatus({ kind: "sent", message: result.message });
    } else {
      setErrors(result.errors ?? {});
      setStatus({ kind: "failed", message: result.message });
    }
  }

  return (
    <AnimatePresence mode="wait">
      {status.kind === "sent" ? (
        <motion.div key="sent" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-start border border-ink/10 p-10" role="status">
          <span className="grid size-12 place-items-center rounded-full bg-ink text-paper">
            <Check className="size-5" />
          </span>
          <p className="display mt-8 text-4xl">Thank you.</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-graphite">
            {status.message} A member of the Artora team usually replies within two working days.
          </p>
          <Button variant="outline" className="mt-8" onClick={() => setStatus({ kind: "idle" })}>
            Send another message
          </Button>
        </motion.div>
      ) : (
        <motion.form key="form" ref={formRef} exit={{ opacity: 0, y: -12 }} onSubmit={onSubmit} noValidate className="space-y-8" aria-describedby={status.kind === "failed" ? "contact-status" : undefined}>
          <fieldset>
            <legend className="eyebrow">I&apos;m writing about</legend>
            <div className="mt-4 flex flex-wrap gap-2">
              {contactTopics.map((t) => (
                <label
                  key={t}
                  className={cn(
                    "cursor-pointer rounded-full border px-4 py-2 text-[13px] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-1",
                    topic === t ? "border-ink bg-ink text-paper" : "border-ink/15 text-graphite hover:border-ink/40",
                  )}
                >
                  <input type="radio" name="topic" value={t} checked={topic === t} onChange={() => setTopic(t)} className="sr-only" />
                  {t}
                </label>
              ))}
            </div>
          </fieldset>

          {artwork && (
            <div className="flex items-center justify-between gap-4 border border-ink/10 bg-canvas px-4 py-3 text-sm">
              <p>
                Regarding <span className="italic">{artwork.shortTitle}</span>
                <span className="text-graphite"> — {getArtist(artwork.artistId)?.name}</span>
              </p>
              <button type="button" onClick={() => setArtworkId("")} className="grid size-8 place-items-center rounded-full hover:bg-stone" aria-label="Remove artwork reference">
                <X className="size-3.5" />
              </button>
            </div>
          )}

          <div className="grid gap-8 sm:grid-cols-2">
            <Field name="name" label="Full name" error={errors.name} autoComplete="name" />
            <Field name="email" label="Email" type="email" error={errors.email} autoComplete="email" />
          </div>
          <Field name="message" label="Message" error={errors.message} textarea />

          {/* Honeypot for bots — hidden from people and assistive tech. */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />

          {status.kind === "failed" && (
            <p id="contact-status" role="alert" className="flex items-start gap-2 text-sm text-accent">
              <AlertCircle className="mt-0.5 size-4 shrink-0" /> {status.message}
            </p>
          )}

          <Button type="submit" disabled={status.kind === "sending"} arrow={status.kind !== "sending"} className="min-w-44">
            {status.kind === "sending" ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Sending…
              </>
            ) : (
              "Send message"
            )}
          </Button>
          <p className="text-xs text-taupe">We only use your details to reply to your message.</p>
        </motion.form>
      )}
    </AnimatePresence>
  );
}

interface FieldProps {
  name: string;
  label: string;
  error?: string;
  type?: string;
  textarea?: boolean;
  autoComplete?: string;
}

function Field({ name, label, error, type = "text", textarea, autoComplete }: FieldProps) {
  const id = `contact-${name}`;
  const cls = cn(
    "peer w-full border-b bg-transparent pb-3 pt-2 text-base transition-colors focus:outline-none",
    error ? "border-accent" : "border-ink/20 focus:border-ink",
  );
  const describedBy = error ? `${id}-error` : undefined;
  return (
    <div>
      <label htmlFor={id} className="eyebrow">
        {label}
      </label>
      {textarea ? (
        <textarea id={id} name={name} rows={5} maxLength={4000} required className={cn(cls, "resize-none")} aria-invalid={!!error} aria-describedby={describedBy} />
      ) : (
        <input id={id} name={name} type={type} required autoComplete={autoComplete} maxLength={254} className={cls} aria-invalid={!!error} aria-describedby={describedBy} />
      )}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-xs text-accent">
          {error}
        </p>
      )}
    </div>
  );
}
