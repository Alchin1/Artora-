import "server-only";
import { artworkFieldsSchema, MAX_UPLOAD_BYTES, rightsSchema, type ArtworkFields } from "@/lib/accounts";
import { fieldErrors } from "@/lib/forms";
import { ValidationError } from "./api";
import { HttpError } from "./http";

/**
 * Reads a multipart artwork submission. The rights confirmation is
 * required on every create and edit; the image is required on create.
 */
export async function readArtworkForm(request: Request, { imageRequired }: { imageRequired: boolean }) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_UPLOAD_BYTES + 256 * 1024) throw new HttpError(413, "Images must be 4 MB or smaller.");
  if (!(request.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    throw new HttpError(415, "Expected a form upload.");
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new HttpError(400, "We couldn't read that upload. Please try again.");
  }
  const text = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : undefined;
  };
  const fields = artworkFieldsSchema.safeParse({
    title: text("title"),
    artistName: text("artistName"),
    description: text("description"),
    year: text("year"),
    medium: text("medium"),
    heightCm: text("heightCm"),
    widthCm: text("widthCm"),
    category: text("category"),
  });
  const rights = rightsSchema.safeParse({ rightsConfirmed: text("rightsConfirmed") === "true" });
  const file = form.get("image");
  const image = file instanceof File && file.size > 0 ? file : null;

  const errors = {
    ...(fields.success ? {} : fieldErrors(fields.error)),
    ...(rights.success ? {} : fieldErrors(rights.error)),
    ...(imageRequired && !image ? { image: "Please choose an image of your artwork." } : {}),
  };
  if (Object.keys(errors).length || !fields.success) throw new ValidationError(errors);
  return { fields: fields.data as ArtworkFields, image };
}
