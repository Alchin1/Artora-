"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { newsletterSchema } from "@/lib/forms";
import { postForm } from "@/lib/api-client";

type Status = { kind: "idle" | "loading" } | { kind: "done" | "error"; message: string };

/** Newsletter sign-up, stored via POST /api/newsletter. */
export function Newsletter() {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const local = newsletterSchema.safeParse({ email, website });
    if (!local.success) {
      setStatus({ kind: "error", message: "Please enter a valid email address." });
      return;
    }
    setStatus({ kind: "loading" });
    const result = await postForm("/api/newsletter", { email, website });
    setStatus(result.ok ? { kind: "done", message: result.message } : { kind: "error", message: result.message });
  }

  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        {status.kind === "done" ? (
          <motion.p key="done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 py-4 text-paper" role="status">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-paper text-ink">
              <Check className="size-4" />
            </span>
            {status.message}
          </motion.p>
        ) : (
          <motion.form key="form" exit={{ opacity: 0, y: -8 }} onSubmit={onSubmit} noValidate className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status.kind === "error") setStatus({ kind: "idle" });
              }}
              placeholder="Your email address"
              aria-invalid={status.kind === "error"}
              aria-describedby="newsletter-hint"
              className="h-13 flex-1 rounded-full border border-paper/20 bg-transparent px-6 text-sm text-paper placeholder:text-paper/60 focus:border-paper focus:outline-none"
            />
            {/* Honeypot for bots — hidden from people and assistive tech. */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="absolute -left-[9999px] size-px opacity-0"
            />
            <Button type="submit" variant="light" disabled={status.kind === "loading"} className="h-13 min-w-40">
              {status.kind === "loading" ? <Loader2 className="size-4 animate-spin" aria-label="Subscribing" /> : "Subscribe"}
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
      <p
        id="newsletter-hint"
        role={status.kind === "error" ? "alert" : undefined}
        className={status.kind === "error" ? "mt-3 text-xs text-[#e9a58f]" : "mt-3 text-xs text-paper/70"}
      >
        {status.kind === "error" ? status.message : "One letter a month. No noise. Unsubscribe anytime."}
      </p>
    </div>
  );
}
