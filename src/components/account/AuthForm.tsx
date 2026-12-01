"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FormMessage, TextField } from "@/components/forms/Field";
import { PASSWORD_MIN, signInSchema, signUpSchema } from "@/lib/accounts";
import { fieldErrors, type FieldErrors } from "@/lib/forms";
import { safeNext, sendJson } from "@/lib/api-client";
import { refreshSession } from "@/lib/session-client";

/** Sign-in and sign-up form. */
export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const signUp = mode === "sign-up";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const parsed = (signUp ? signUpSchema : signInSchema).safeParse(form);
    if (!parsed.success) {
      const found = fieldErrors(parsed.error);
      setErrors(found);
      const first = ["displayName", "email", "password"].find((k) => found[k]);
      if (first) e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setErrors({});
    setMessage(null);
    setBusy(true);
    const result = await sendJson(signUp ? "/api/auth/sign-up" : "/api/auth/sign-in", "POST", form);
    if (result.ok) {
      await refreshSession();
      // Note: calling router.refresh() here would cancel this navigation.
      router.push(signUp ? safeNext(params.get("next"), "/my-artworks/new") : next);
      return;
    }
    setBusy(false);
    setErrors(result.errors ?? {});
    setMessage(result.message);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-7">
      {message && <FormMessage kind="error">{message}</FormMessage>}
      {signUp && <TextField name="displayName" label="Your name" autoComplete="name" required maxLength={60} error={errors.displayName} />}
      <TextField name="email" label="Email" type="email" autoComplete="email" required maxLength={254} error={errors.email} />
      <div className="relative">
        <TextField
          name="password"
          label="Password"
          type={showPassword ? "text" : "password"}
          autoComplete={signUp ? "new-password" : "current-password"}
          required
          maxLength={128}
          error={errors.password}
          hint={signUp ? `At least ${PASSWORD_MIN} characters. A short phrase works well.` : undefined}
        />
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          className="absolute right-0 top-7 grid size-9 place-items-center rounded-full text-taupe hover:text-ink"
          aria-label={showPassword ? "Hide password" : "Show password"}
          aria-pressed={showPassword}
        >
          {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {/* Honeypot for bots — hidden from people and assistive tech. */}
      {signUp && <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />}

      <Button type="submit" disabled={busy} arrow={!busy} className="w-full">
        {busy ? (
          <>
            <Loader2 className="size-4 animate-spin" /> {signUp ? "Creating your account…" : "Signing in…"}
          </>
        ) : signUp ? (
          "Create account"
        ) : (
          "Sign in"
        )}
      </Button>

      <p className="text-center text-sm text-graphite">
        {signUp ? "Already a member? " : "New to Artora? "}
        <Link
          href={`${signUp ? "/sign-in" : "/sign-up"}${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="link-underline pb-0.5 text-ink"
        >
          {signUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
