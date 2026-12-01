import { z } from "zod";

/** Shared by the browser (instant feedback) and the API routes (authoritative). */

export const contactTopics = ["General inquiry", "About an artwork", "Education & groups", "Press & partnerships"] as const;

const email = z.string({ error: "Please enter your email address." }).trim().toLowerCase().email("Please enter a valid email address.").max(254);

export const contactSchema = z.object({
  topic: z.enum(contactTopics, { error: "Please choose a topic." }),
  name: z.string({ error: "Please tell us your name." }).trim().min(1, "Please tell us your name.").max(120, "That name is a little long."),
  email,
  message: z
    .string({ error: "Please write a message." })
    .trim()
    .min(10, "A few more words, please (10+ characters).")
    .max(4000, "Please keep your message under 4,000 characters."),
  artworkId: z.string().trim().max(120).optional().or(z.literal("")),
  /** Honeypot: real visitors never see or fill this field. */
  website: z.string().max(500).optional(),
});

export const newsletterSchema = z.object({
  email,
  website: z.string().max(500).optional(),
});

export type ContactInput = z.infer<typeof contactSchema>;
export type NewsletterInput = z.infer<typeof newsletterSchema>;

export type FieldErrors = Partial<Record<string, string>>;

/** Flattens zod issues into one message per field. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

/** The JSON shape every form endpoint returns. */
export type ApiResult = { ok: true; message: string } | { ok: false; message: string; errors?: FieldErrors };
