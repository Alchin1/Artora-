import { connection } from "next/server";
import { route } from "@/lib/server/api";
import { getCurrentUser } from "@/lib/server/auth";
import { canView, getImageKeys } from "@/lib/server/community";
import { HttpError } from "@/lib/server/http";
import { getObjectStore } from "@/lib/server/objects";

/**
 * GET /api/community/images/:id/:variant — streams an uploaded image from
 * private storage. Published images are cached publicly (the URL carries a
 * version number); pending or rejected ones are only shown to their owner
 * and administrators, and never cached.
 */
export const GET = route<RouteContext<"/api/community/images/[id]/[variant]">>(async (_request, { params }) => {
  await connection();
  const { id, variant } = await params;
  if (variant !== "image" && variant !== "texture") throw new HttpError(404, "Not found.");
  const found = await getImageKeys(id);
  if (!found) throw new HttpError(404, "Not found.");
  const published = found.work.status === "approved";
  if (!published && !canView(found.work, await getCurrentUser())) throw new HttpError(404, "Not found.");

  const object = await getObjectStore().get(variant === "image" ? found.image : found.texture);
  if (!object) throw new HttpError(404, "Not found.");
  const body = Buffer.isBuffer(object.body) ? new Uint8Array(object.body) : object.body;
  return new Response(body, {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      // Short-lived so deleted or unpublished works disappear from caches quickly.
      "Cache-Control": published ? "public, max-age=3600, s-maxage=600, stale-while-revalidate=60" : "private, no-store",
    },
  });
});
