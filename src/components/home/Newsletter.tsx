"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

type Status = "idle" | "loading" | "done" | "error";

/** Demo subscription form — nothing is sent anywhere. */
export function Newsletter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setStatus("error");
      return;
    }
    setStatus("loading");
    await new Promise((r) => setTimeout(r, 900));
    setStatus("done");
  }

  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        {status === "done" ? (
          <motion.p
            key="done"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 py-4 text-paper"
          >
            <span className="grid size-8 place-items-center rounded-full bg-paper text-ink">
              <Check className="size-4" />
            </span>
            Thank you — you&apos;re on the list for the next opening.
          </motion.p>
        ) : (
          <motion.form
            key="form"
            exit={{ opacity: 0, y: -8 }}
            onSubmit={onSubmit}
            noValidate
            className="flex flex-col gap-3 sm:flex-row"
          >
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status === "error") setStatus("idle");
              }}
              placeholder="Your email address"
              aria-invalid={status === "error"}
              aria-describedby="newsletter-hint"
              className="h-13 flex-1 rounded-full border border-paper/20 bg-transparent px-6 text-sm text-paper placeholder:text-paper/40 focus:border-paper focus:outline-none"
            />
            <Button type="submit" variant="light" disabled={status === "loading"} className="h-13 min-w-40">
              {status === "loading" ? <Loader2 className="size-4 animate-spin" /> : "Subscribe"}
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
      <p id="newsletter-hint" className={status === "error" ? "mt-3 text-xs text-[#e9a58f]" : "mt-3 text-xs text-paper/40"}>
        {status === "error" ? "Please enter a valid email address." : "One letter a month. No noise. Unsubscribe anytime."}
      </p>
    </div>
  );
}
