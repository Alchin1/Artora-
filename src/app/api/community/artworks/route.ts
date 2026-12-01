import { respond, route, uploadLimiter } from "@/lib/server/api";
import { requireUser } from "@/lib/server/auth";
import { readArtworkForm } from "@/lib/server/artwork-form";
import { createWork } from "@/lib/server/community";

/** POST /api/community/artworks — uploads and immediately publishes a new artwork (multipart). */
export const POST = route(
  async (request) => {
    const user = await requireUser();
    const { fields, image } = await readArtworkForm(request, { imageRequired: true });
    const id = await createWork(user, fields, image!);
    return respond({ ok: true, id, message: "Your artwork is now published in the Community Gallery." }, 201);
  },
  { limiter: uploadLimiter },
);

