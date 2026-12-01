"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const topics = ["General inquiry", "Acquiring a work", "Artist submission", "Press & partnerships"];

type Errors = Partial<Record<"name" | "email" | "message", string>>;

function validate(data: FormData): Errors {
  const errors: Errors = {};
  if (!String(data.get("name") ?? "").trim()) errors.name = "Please tell us your name.";
  if (!/^\S+@\S+\.\S+$/.test(String(data.get("email") ?? ""))) errors.email = "Please enter a valid email address.";
  if (String(data.get("message") ?? "").trim().length < 10) errors.message = "A few more words, please (10+ characters).";
  return errors;
}

/** Demo contact form — validates locally and simulates sending. */
export function ContactForm() {
  const [topic, setTopic] = useState(topics[0]);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = validate(new FormData(e.currentTarget));
    setErrors(found);
    if (Object.keys(found).length) return;
    setStatus("sending");
    await new Promise((r) => setTimeout(r, 1100));
    setStatus("sent");
  }

  return (
    <AnimatePresence mode="wait">
      {status === "sent" ? (
        <motion.div
          key="sent"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-start border border-ink/10 p-10"
        >
          <span className="grid size-12 place-items-center rounded-full bg-ink text-paper">
            <Check className="size-5" />
          </span>
          <p className="display mt-8 text-4xl">Thank you.</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-graphite">
            Your message has been received. A member of the Artora team would usually reply within two working days.
            (This is a demo — nothing was actually sent.)
          </p>
          <Button variant="outline" className="mt-8" onClick={() => setStatus("idle")}>
            Send another message
          </Button>
        </motion.div>
      ) : (
        <motion.form key="form" exit={{ opacity: 0, y: -12 }} onSubmit={onSubmit} noValidate className="space-y-8">
          <fieldset>
            <legend className="eyebrow">I&apos;m writing about</legend>
            <div className="mt-4 flex flex-wrap gap-2">
              {topics.map((t) => (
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

          <div className="grid gap-8 sm:grid-cols-2">
            <Field name="name" label="Full name" error={errors.name} autoComplete="name" />
            <Field name="email" label="Email" type="email" error={errors.email} autoComplete="email" />
          </div>
          <Field name="message" label="Message" error={errors.message} textarea />

          <Button type="submit" disabled={status === "sending"} arrow={status !== "sending"} className="min-w-44">
            {status === "sending" ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Sending…
              </>
            ) : (
              "Send message"
            )}
          </Button>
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
    "peer w-full border-b bg-transparent pb-3 pt-2 text-base transition-colors placeholder:text-transparent focus:outline-none",
    error ? "border-accent" : "border-ink/20 focus:border-ink",
  );
  return (
    <div>
      <label htmlFor={id} className="eyebrow">
        {label}
      </label>
      {textarea ? (
        <textarea id={id} name={name} rows={5} className={cn(cls, "resize-none")} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />
      ) : (
        <input id={id} name={name} type={type} autoComplete={autoComplete} className={cls} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />
      )}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-xs text-accent">
          {error}
        </p>
      )}
    </div>
  );
}
