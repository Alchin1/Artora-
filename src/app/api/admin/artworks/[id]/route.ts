import { reviewSchema } from "@/lib/accounts";
import { parseJson, respond, route } from "@/lib/server/api";
import { requireAdmin } from "@/lib/server/auth";
import { reviewWork } from "@/lib/server/community";

/** POST /api/admin/artworks/:id — approve or reject a submission (administrators only). */
export const POST = route<RouteContext<"/api/admin/artworks/[id]">>(async (request, { params }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  const review = await parseJson(request, reviewSchema);
  await reviewWork(admin, id, review.decision, review.decision === "reject" ? review.note : "");
  return respond({ ok: true, message: review.decision === "approve" ? "Published to the Community Gallery." : "Marked as not approved." });
});
