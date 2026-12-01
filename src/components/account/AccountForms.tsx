"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FormMessage, TextArea, TextField } from "@/components/forms/Field";
import { deleteAccountSchema, passwordChangeSchema, PASSWORD_MIN, profileSchema } from "@/lib/accounts";
import { fieldErrors, type FieldErrors } from "@/lib/forms";
import { sendJson } from "@/lib/api-client";
import { refreshSession } from "@/lib/session-client";
import type { z } from "zod";

type Status = { kind: "idle" | "busy" } | { kind: "error" | "success"; message: string };

/** Shared submit logic: validate locally, send, show field errors or a message. */
function useJsonForm<S extends z.ZodType>(schema: S, url: string, method: "PATCH" | "POST" | "DELETE") {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  async function submit(e: FormEvent<HTMLFormElement>, onSuccess?: () => void | Promise<void>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const data = Object.fromEntries(new FormData(formEl));
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      const found = fieldErrors(parsed.error);
      setErrors(found);
      formEl.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`)?.focus();
      return;
    }
    setErrors({});
    setStatus({ kind: "busy" });
    const result = await sendJson(url, method, data);
    if (result.ok) {
      setStatus({ kind: "success", message: result.message });
      await onSuccess?.();
    } else {
      setErrors(result.errors ?? {});
      setStatus({ kind: "error", message: result.message });
    }
  }
  return { errors, status, submit };
}

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="grid gap-8 border-t border-ink/10 py-12 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <h2 className="font-serif text-3xl">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-graphite">{description}</p>
      </div>
      <div className="lg:col-span-7 lg:col-start-6">{children}</div>
    </section>
  );
}

function Message({ status }: { status: Status }) {
  if (status.kind === "error") return <FormMessage kind="error">{status.message}</FormMessage>;
  if (status.kind === "success") return <FormMessage kind="success">{status.message}</FormMessage>;
  return null;
}

export function ProfileForm({ initial }: { initial: { displayName: string; bio: string; location: string; website: string; email: string } }) {
  const router = useRouter();
  const { errors, status, submit } = useJsonForm(profileSchema, "/api/account", "PATCH");
  return (
    <Section title="Profile" description="Your name is shown as “Shared by” on the artworks you publish.">
      <form
        onSubmit={(e) =>
          submit(e, async () => {
            await refreshSession();
            router.refresh();
          })
        }
        noValidate
        className="space-y-8"
      >
        <Message status={status} />
        <TextField name="displayName" label="Name" defaultValue={initial.displayName} autoComplete="name" maxLength={60} required error={errors.displayName} />
        <TextField name="email" label="Email" defaultValue={initial.email} disabled hint="Your sign-in email can't be changed here." />
        <div className="grid gap-8 sm:grid-cols-2">
          <TextField name="location" label="Location" defaultValue={initial.location} maxLength={80} error={errors.location} />
          <TextField name="website" label="Website" type="url" placeholder="https://" defaultValue={initial.website} maxLength={200} error={errors.website} />
        </div>
        <TextArea name="bio" label="Short bio" rows={4} defaultValue={initial.bio} maxLength={500} error={errors.bio} hint="Up to 500 characters." />
        <Button type="submit" disabled={status.kind === "busy"}>
          {status.kind === "busy" && <Loader2 className="size-4 animate-spin" />} Save profile
        </Button>
      </form>
    </Section>
  );
}

export function PasswordForm() {
  const ref = useRef<HTMLFormElement>(null);
  const { errors, status, submit } = useJsonForm(passwordChangeSchema, "/api/account/password", "POST");
  return (
    <Section title="Password" description="Changing your password signs you out on every other device.">
      <form ref={ref} onSubmit={(e) => submit(e, () => ref.current?.reset())} noValidate className="space-y-8">
        <Message status={status} />
        <TextField name="currentPassword" label="Current password" type="password" autoComplete="current-password" required error={errors.currentPassword} />
        <TextField
          name="newPassword"
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          error={errors.newPassword}
          hint={`At least ${PASSWORD_MIN} characters.`}
        />
        <Button type="submit" variant="outline" disabled={status.kind === "busy"}>
          {status.kind === "busy" && <Loader2 className="size-4 animate-spin" />} Change password
        </Button>
      </form>
    </Section>
  );
}

export function DeleteAccountForm({ artworkCount }: { artworkCount: number }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const { errors, status, submit } = useJsonForm(deleteAccountSchema, "/api/account", "DELETE");
  return (
    <Section title="Delete account" description="Permanently remove your account, your profile and every artwork you have submitted.">
      {!confirming ? (
        <Button type="button" variant="outline" onClick={() => setConfirming(true)} className="hover:!border-accent hover:!bg-accent">
          Delete my account…
        </Button>
      ) : (
        <form
          onSubmit={(e) =>
            submit(e, async () => {
              await refreshSession();
              router.push("/");
            })
          }
          noValidate
          className="space-y-6 rounded-2xl border border-accent/30 p-6"
        >
          <p className="text-sm leading-relaxed">
            This deletes your account and {artworkCount === 1 ? "your 1 artwork" : `all ${artworkCount} of your artworks`}, including their images. It can&apos;t be undone.
          </p>
          <Message status={status} />
          <TextField name="password" label="Enter your password to confirm" type="password" autoComplete="current-password" required error={errors.password} />
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={status.kind === "busy"}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-[13px] text-paper disabled:opacity-60"
            >
              {status.kind === "busy" && <Loader2 className="size-4 animate-spin" />} Permanently delete
            </button>
            <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </Section>
  );
}
