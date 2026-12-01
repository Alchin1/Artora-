import { z } from "zod";

/** Account and community-artwork rules, shared by the browser and the API. */

const email = z
  .string({ error: "Please enter your email address." })
  .trim()
  .toLowerCase()
  .email("Please enter a valid email address.")
  .max(254);

export const PASSWORD_MIN = 10;

const password = z
  .string({ error: "Please choose a password." })
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .max(128, "Please use at most 128 characters.");

const displayName = z
  .string({ error: "Please tell us your name." })
  .trim()
  .min(2, "Please use at least 2 characters.")
  .max(60, "Please use at most 60 characters.");

export const signUpSchema = z
  .object({
    displayName,
    email,
    password,
    website: z.string().max(500).optional(), // honeypot
  })
  .refine((d) => d.password.toLowerCase() !== d.email, { path: ["password"], message: "Your password can't be your email address." });

export const signInSchema = z.object({
  email,
  password: z.string({ error: "Please enter your password." }).min(1, "Please enter your password.").max(128),
});

export const profileSchema = z.object({
  displayName,
  bio: z.string().trim().max(500, "Please keep your bio under 500 characters.").default(""),
  location: z.string().trim().max(80, "Please keep this under 80 characters.").default(""),
  website: z
    .string()
    .trim()
    .max(200)
    .refine((v) => v === "" || /^https?:\/\/[^\s]+\.[^\s]+$/i.test(v), "Please enter a full web address starting with https://")
    .default(""),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Please enter your current password.").max(128),
    newPassword: password,
  })
  .refine((d) => d.currentPassword !== d.newPassword, { path: ["newPassword"], message: "Choose a password you haven't used here." });

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Please enter your password to confirm.").max(128),
});

// ── Community artworks ─────────────────────────────────────────────

export const artworkCategories = [
  "Painting",
  "Drawing",
  "Printmaking",
  "Photography",
  "Digital art",
  "Mixed media",
  "Textile & craft",
] as const;

export type ArtworkCategory = (typeof artworkCategories)[number];

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Vercel functions accept bodies up to 4.5 MB
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MIN_IMAGE_EDGE = 400;
export const MAX_ARTWORKS_PER_USER = 30;
export const MAX_SUBMISSIONS_PER_DAY = 10;

const currentYear = () => new Date().getFullYear();

const numberField = (label: string, min: number, max: number) =>
  z.coerce
    .number({ error: `Please enter the ${label}.` })
    .refine(Number.isFinite, `Please enter the ${label}.`)
    .min(min, `The ${label} must be at least ${min}.`)
    .max(max, `The ${label} must be at most ${max}.`);

export const artworkFieldsSchema = z.object({
  title: z.string({ error: "Please add a title." }).trim().min(1, "Please add a title.").max(120, "Please keep the title under 120 characters."),
  artistName: z
    .string({ error: "Please add the artist's name." })
    .trim()
    .min(2, "Please add the artist's name.")
    .max(120, "Please keep the name under 120 characters."),
  description: z
    .string({ error: "Please describe the work." })
    .trim()
    .min(20, "Please write at least 20 characters about the work.")
    .max(2000, "Please keep the description under 2,000 characters."),
  year: z.coerce
    .number({ error: "Please enter the year." })
    .int("Please enter a whole year, e.g. 2024.")
    .min(1000, "Please enter a year after 1000.")
    .refine((y) => y <= currentYear(), "The year can't be in the future."),
  medium: z.string({ error: "Please add the medium." }).trim().min(2, "Please add the medium, e.g. Oil on canvas.").max(120),
  heightCm: numberField("height", 1, 2000),
  widthCm: numberField("width", 1, 2000),
  category: z.enum(artworkCategories, { error: "Please choose a category." }),
});

export const rightsSchema = z.object({
  rightsConfirmed: z.literal(true, { error: "Please confirm you own this work or have permission to publish it." }),
});

export type ArtworkFields = z.infer<typeof artworkFieldsSchema>;

/** Works are published as soon as they are uploaded; enough reports hide them. */
export type ArtworkStatus = "published" | "hidden";

/** A work is hidden from the public once this many different visitors report it. */
export const REPORT_HIDE_THRESHOLD = 3;

export const reportReasons = [
  "Not the uploader's work (copyright)",
  "Offensive or inappropriate",
  "Spam or misleading",
  "Something else",
] as const;

export const reportSchema = z.object({
  reason: z.enum(reportReasons, { error: "Please choose a reason." }),
  details: z.string().trim().max(1000, "Please keep this under 1,000 characters.").default(""),
  website: z.string().max(500).optional(), // honeypot
});

export const formatCm = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
export const formatDimensions = (h: number, w: number) => `${formatCm(h)} × ${formatCm(w)} cm`;
