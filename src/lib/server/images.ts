import "server-only";
import sharp, { type Metadata } from "sharp";
import { ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_BYTES, MIN_IMAGE_EDGE } from "@/lib/accounts";
import { HttpError } from "./http";

export interface ProcessedImage {
  image: Buffer; // page quality, ≤ 1600 px
  texture: Buffer; // 3D texture, ≤ 1024 px
  width: number;
  height: number;
  blurDataURL: string;
  dominantColor: string;
}

/** Recognises JPEG, PNG and WebP by their leading bytes rather than trusting the file name or MIME type. */
export function sniffImageType(bytes: Uint8Array): (typeof ACCEPTED_IMAGE_TYPES)[number] | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) return "image/png";
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
    return "image/webp";
  return null;
}

/**
 * Validates an uploaded file and produces the images Artora stores.
 * The picture is fully decoded and re-encoded, which strips metadata
 * (including GPS location) and neutralises malformed or disguised files.
 */
export async function processUpload(file: File): Promise<ProcessedImage> {
  if (file.size === 0) throw new HttpError(422, "The image file is empty.");
  if (file.size > MAX_UPLOAD_BYTES) throw new HttpError(413, "Images must be 4 MB or smaller.");
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
    throw new HttpError(415, "Please upload a JPEG, PNG or WebP image.");
  }
  const input = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffImageType(input);
  if (!sniffed) throw new HttpError(415, "That file doesn't look like a JPEG, PNG or WebP image.");

  let meta: Metadata;
  try {
    // limitInputPixels guards against decompression bombs.
    meta = await sharp(input, { limitInputPixels: 50_000_000 }).metadata();
  } catch {
    throw new HttpError(422, "We couldn't read that image. Please try another file.");
  }
  if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format)) throw new HttpError(415, "Please upload a JPEG, PNG or WebP image.");
  if ((meta.pages ?? 1) > 1) throw new HttpError(415, "Animated images aren't supported.");

  const base = () => sharp(input, { limitInputPixels: 50_000_000 }).rotate(); // apply EXIF orientation
  try {
    const oriented = await base().toBuffer({ resolveWithObject: true });
    const { width, height } = oriented.info;
    if (Math.min(width, height) < MIN_IMAGE_EDGE) {
      throw new HttpError(422, `Images must be at least ${MIN_IMAGE_EDGE} px on their shorter side.`);
    }
    const ratio = width / height;
    if (ratio > 4 || ratio < 0.25) throw new HttpError(422, "That image is too long and thin to hang well. Please crop it a little.");

    const fit = (size: number) => ({ width: size, height: size, fit: "inside" as const, withoutEnlargement: true });
    const flatten = { background: "#ffffff" }; // transparent PNGs get a paper-white ground
    const [image, texture, tiny, stats] = await Promise.all([
      base().flatten(flatten).resize(fit(1600)).jpeg({ quality: 84, progressive: true, mozjpeg: true }).toBuffer({ resolveWithObject: true }),
      base().flatten(flatten).resize(fit(1024)).jpeg({ quality: 80, mozjpeg: true }).toBuffer(),
      base().flatten(flatten).resize(16, 16, { fit: "inside" }).jpeg({ quality: 50 }).toBuffer(),
      base().flatten(flatten).stats(),
    ]);
    const { r, g, b } = stats.dominant;
    return {
      image: image.data,
      texture,
      width: image.info.width,
      height: image.info.height,
      blurDataURL: `data:image/jpeg;base64,${tiny.toString("base64")}`,
      dominantColor: "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join(""),
    };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(422, "We couldn't process that image. Please try another file.");
  }
}
