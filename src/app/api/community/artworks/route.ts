import { respond, route, uploadLimiter } from "@/lib/server/api";
import { requireUser } from "@/lib/server/auth";
import { readArtworkForm } from "@/lib/server/artwork-form";
import { createWork } from "@/lib/server/community";

/** POST /api/community/artworks — submits a new artwork for review (multipart). */
export const POST = route(
  async (request) => {
    const user = await requireUser();
    const { fields, image } = await readArtworkForm(request, { imageRequired: true });
    const id = await createWork(user, fields, image!);
    return respond({ ok: true, id, message: "Thank you — your artwork has been submitted for review." }, 201);
  },
  { limiter: uploadLimiter },
);

