import { respond, route, uploadLimiter } from "@/lib/server/api";
import { requireUser } from "@/lib/server/auth";
import { readArtworkForm } from "@/lib/server/artwork-form";
import { deleteWork, updateWork } from "@/lib/server/community";

type Ctx = RouteContext<"/api/community/artworks/[id]">;

/** PATCH /api/community/artworks/:id — edits your artwork (multipart; image optional). Changes are live immediately. */
export const PATCH = route<Ctx>(
  async (request, { params }) => {
    const user = await requireUser();
    const { id } = await params;
    const { fields, image } = await readArtworkForm(request, { imageRequired: false });
    await updateWork(user, id, fields, image);
    return respond({ ok: true, message: "Your changes have been saved." });
  },
  { limiter: uploadLimiter },
);

/** DELETE /api/community/artworks/:id — deletes your own artwork. */
export const DELETE = route<Ctx>(async (_request, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  await deleteWork(user, id);
  return respond({ ok: true, message: "The artwork has been deleted." });
});
