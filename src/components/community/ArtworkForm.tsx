"use client";

import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, RefreshCw, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FormMessage, SelectField, TextArea, TextField } from "@/components/forms/Field";
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_UPLOAD_BYTES,
  MIN_IMAGE_EDGE,
  artworkCategories,
  artworkFieldsSchema,
  formatDimensions,
  rightsSchema,
} from "@/lib/accounts";
import { communityImageUrl, type CommunityWork } from "@/lib/community-shared";
import { fieldErrors, type FieldErrors } from "@/lib/forms";
import { uploadForm } from "@/lib/api-client";
import { cn } from "@/lib/utils";

interface Preview {
  url: string;
  width: number;
  height: number;
  file: File | null;
}

/** Checks a chosen file in the browser before it is uploaded (the server checks again). */
function readImage(file: File): Promise<Preview> {
  return new Promise((resolve, reject) => {
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
      reject(new Error("Please choose a JPEG, PNG or WebP image."));
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      reject(new Error(`That image is ${(file.size / 1024 / 1024).toFixed(1)} MB. Please choose one of 4 MB or less.`));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (Math.min(img.naturalWidth, img.naturalHeight) < MIN_IMAGE_EDGE) {
        URL.revokeObjectURL(url);
        reject(new Error(`Please use an image at least ${MIN_IMAGE_EDGE} px on its shorter side.`));
        return;
      }
      resolve({ url, width: img.naturalWidth, height: img.naturalHeight, file });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("We couldn't read that image. Please try another file."));
    };
    img.src = url;
  });
}

/** Create or edit form for a community artwork, with a live framed preview. */
export function ArtworkForm({ initial }: { initial?: CommunityWork }) {
  const router = useRouter();
  const editing = !!initial;
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Preview | null>(
    initial ? { url: communityImageUrl(initial), width: initial.imageWidth, height: initial.imageHeight, file: null } : null,
  );
  const [values, setValues] = useState({
    title: initial?.title ?? "",
    artistName: initial?.artistName ?? "",
    year: initial ? String(initial.year) : "",
    medium: initial?.medium ?? "",
    heightCm: initial ? String(initial.heightCm) : "",
    widthCm: initial ? String(initial.widthCm) : "",
    category: initial?.category ?? "",
    description: initial?.description ?? "",
  });
  const [rights, setRights] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  // Release object URLs for local previews.
  useEffect(() => () => void (preview?.file && URL.revokeObjectURL(preview.url)), [preview]);

  const set = (k: keyof typeof values) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  async function choose(file: File | undefined) {
    if (!file) return;
    try {
      const next = await readImage(file);
      setPreview(next);
      setErrors((er) => ({ ...er, image: undefined }));
    } catch (e) {
      setErrors((er) => ({ ...er, image: (e as Error).message }));
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    void choose(e.dataTransfer.files[0]);
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = artworkFieldsSchema.safeParse(values);
    const rightsOk = rightsSchema.safeParse({ rightsConfirmed: rights });
    const found: FieldErrors = {
      ...(fields.success ? {} : fieldErrors(fields.error)),
      ...(rightsOk.success ? {} : fieldErrors(rightsOk.error)),
      ...(!preview ? { image: "Please choose an image of your artwork." } : {}),
    };
    if (Object.values(found).some(Boolean)) {
      setErrors(found);
      const first = ["image", "title", "artistName", "year", "medium", "heightCm", "widthCm", "category", "description", "rightsConfirmed"].find((k) => found[k]);
      e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const form = new FormData();
    Object.entries(values).forEach(([k, v]) => form.set(k, v));
    form.set("rightsConfirmed", "true");
    if (preview?.file) form.set("image", preview.file);

    setMessage(null);
    setProgress(0);
    const result = await uploadForm(
      editing ? `/api/community/artworks/${initial!.id}` : "/api/community/artworks",
      editing ? "PATCH" : "POST",
      form,
      setProgress,
    );
    if (result.ok) {
      router.push(`/my-artworks?${editing ? "updated" : "submitted"}=1`);
      return;
    }
    setProgress(null);
    setErrors(result.errors ?? {});
    setMessage(result.status === 401 ? "Your session has ended. Please sign in again." : result.message);
  }

  const busy = progress !== null;
  const aspect = preview ? preview.width / preview.height : 4 / 5;
  const dims = Number(values.heightCm) > 0 && Number(values.widthCm) > 0 ? formatDimensions(Number(values.heightCm), Number(values.widthCm)) : "";

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-12 lg:grid-cols-12 lg:gap-16">
      {/* Image and live preview */}
      <div className="lg:col-span-6">
        <div className="lg:sticky lg:top-28">
          <p className="eyebrow">Image</p>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
              "mt-3 flex min-h-[420px] items-center justify-center bg-canvas p-[9%] transition-colors",
              dragging && "bg-stone",
              errors.image && "ring-1 ring-accent",
            )}
          >
            {preview ? (
              <figure className="w-full" style={{ maxWidth: aspect >= 1 ? "100%" : `${Math.max(aspect * 100, 45)}%` }}>
                <div className="frame">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the chosen file */}
                  <img src={preview.url} alt="Preview of your artwork" className="w-full" style={{ aspectRatio: aspect }} />
                </div>
                <figcaption className="mt-5 text-center">
                  <span className="block font-serif text-xl italic">{values.title || "Untitled"}</span>
                  <span className="mt-1 block text-xs text-graphite">
                    {[values.artistName, values.year].filter(Boolean).join(", ") || "Artist, year"}
                    {dims && ` · ${dims}`}
                  </span>
                </figcaption>
              </figure>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex flex-col items-center gap-3 text-center text-graphite"
              >
                <span className="grid size-14 place-items-center rounded-full border border-ink/15 bg-paper">
                  <ImagePlus className="size-5" strokeWidth={1.5} />
                </span>
                <span className="font-serif text-2xl text-ink">Drop an image here</span>
                <span className="text-sm">or click to choose a file</span>
              </button>
            )}
          </div>
          <input
            ref={inputRef}
            id="field-image"
            name="image"
            type="file"
            accept={ACCEPTED_IMAGE_TYPES.join(",")}
            className="sr-only"
            aria-describedby="image-help"
            onChange={(e) => {
              void choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p id="image-help" className={cn("text-xs", errors.image ? "text-accent" : "text-taupe")} role={errors.image ? "alert" : undefined}>
              {errors.image ?? `JPEG, PNG or WebP · up to 4 MB · at least ${MIN_IMAGE_EDGE} px. Location data is removed.`}
            </p>
            {preview && (
              <div className="flex gap-2">
                <button type="button" onClick={() => inputRef.current?.click()} className="flex items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 text-xs hover:border-ink">
                  <RefreshCw className="size-3" /> Replace
                </button>
                {preview.file && !editing && (
                  <button type="button" onClick={() => setPreview(null)} className="flex items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 text-xs hover:border-ink">
                    <X className="size-3" /> Remove
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="space-y-8 lg:col-span-6">
        {message && <FormMessage kind="error">{message}</FormMessage>}
        {editing && initial?.status !== "pending" && (
          <FormMessage kind="success">Saving changes will send this artwork back for review before it appears publicly again.</FormMessage>
        )}
        <TextField name="title" label="Title" value={values.title} onChange={set("title")} maxLength={120} required error={errors.title} />
        <div className="grid gap-8 sm:grid-cols-2">
          <TextField name="artistName" label="Artist name" value={values.artistName} onChange={set("artistName")} maxLength={120} required error={errors.artistName} />
          <TextField name="year" label="Year" inputMode="numeric" value={values.year} onChange={set("year")} maxLength={4} required error={errors.year} />
        </div>
        <div className="grid gap-8 sm:grid-cols-2">
          <TextField name="medium" label="Medium" placeholder="e.g. Oil on canvas" value={values.medium} onChange={set("medium")} maxLength={120} required error={errors.medium} />
          <SelectField name="category" label="Category" value={values.category} onChange={set("category")} options={artworkCategories} required error={errors.category} />
        </div>
        <fieldset>
          <legend className="sr-only">Dimensions</legend>
          <div className="grid grid-cols-2 gap-8">
            <TextField name="heightCm" label="Height (cm)" inputMode="decimal" value={values.heightCm} onChange={set("heightCm")} required error={errors.heightCm} />
            <TextField name="widthCm" label="Width (cm)" inputMode="decimal" value={values.widthCm} onChange={set("widthCm")} required error={errors.widthCm} />
          </div>
          <p className="mt-2 text-xs text-taupe">Used to hang your work at true scale in the 3D gallery.</p>
        </fieldset>
        <TextArea
          name="description"
          label="Description"
          rows={6}
          value={values.description}
          onChange={set("description")}
          maxLength={2000}
          required
          error={errors.description}
          hint={`${values.description.trim().length} / 2,000 characters · tell visitors about the work, its making or its story.`}
        />

        <div className={cn("rounded-2xl border p-5", errors.rightsConfirmed ? "border-accent" : "border-ink/10")}>
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
            <input
              type="checkbox"
              name="rightsConfirmed"
              checked={rights}
              onChange={(e) => {
                setRights(e.target.checked);
                setErrors((er) => ({ ...er, rightsConfirmed: undefined }));
              }}
              className="mt-1 size-4 shrink-0 accent-ink"
              aria-invalid={!!errors.rightsConfirmed}
              aria-describedby={errors.rightsConfirmed ? "rights-error" : undefined}
            />
            <span>
              <span className="flex items-center gap-1.5 font-medium">
                <ShieldCheck className="size-4" strokeWidth={1.5} /> I own this artwork or have permission to publish it
              </span>
              <span className="mt-1 block text-graphite">
                I confirm I hold the rights to this image, and I agree to it being shown publicly on Artora once approved. I can remove it at any time.
              </span>
            </span>
          </label>
          {errors.rightsConfirmed && (
            <p id="rights-error" className="mt-2 text-xs text-accent">
              {errors.rightsConfirmed}
            </p>
          )}
        </div>

        {busy && (
          <div role="status" aria-live="polite">
            <div className="h-1 overflow-hidden rounded-full bg-stone">
              <div className="h-full bg-ink transition-all duration-300" style={{ width: `${Math.round((progress ?? 0) * 100)}%` }} />
            </div>
            <p className="mt-2 text-xs text-taupe">{(progress ?? 0) < 1 ? `Uploading… ${Math.round((progress ?? 0) * 100)}%` : "Processing your image…"}</p>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy} arrow={!busy}>
            {busy ? (
              <>
                <Loader2 className="size-4 animate-spin" /> {editing ? "Saving…" : "Submitting…"}
              </>
            ) : editing ? (
              "Save and send for review"
            ) : (
              "Submit for review"
            )}
          </Button>
          <Button type="button" variant="outline" disabled={busy} onClick={() => router.push("/my-artworks")}>
            Cancel
          </Button>
        </div>
        <p className="text-xs text-taupe">Our team reviews every submission, usually within a few days. You can follow its status in My artworks.</p>
      </div>
    </form>
  );
}
