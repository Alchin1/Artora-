import { connection } from "next/server";
import { z } from "zod";
import { favoriteLimiter, parseJson, respond, route } from "@/lib/server/api";
import { getCurrentUser, requireUser } from "@/lib/server/auth";
import { addFavorite, listFavoriteRefs, removeFavorite } from "@/lib/server/favorites";

const bodySchema = z.object({ ref: z.string().trim().min(1).max(120) });

/** GET /api/favorites — the signed-in member's saved artwork ids (private, never cached). */
export const GET = route(async () => {
  await connection();
  const user = await getCurrentUser();
  return respond({ ok: true, signedIn: !!user, refs: user ? await listFavoriteRefs(user.id) : [] });
});

/** POST /api/favorites { ref } — save an artwork to My Collection. */
export const POST = route(
  async (request) => {
    const user = await requireUser();
    const { ref } = await parseJson(request, bodySchema);
    await addFavorite(user, ref);
    return respond({ ok: true, message: "Saved to My Collection.", saved: true });
  },
  { limiter: favoriteLimiter },
);

/** DELETE /api/favorites { ref } — remove an artwork from My Collection. */
export const DELETE = route(
  async (request) => {
    const user = await requireUser();
    const { ref } = await parseJson(request, bodySchema);
    await removeFavorite(user, ref);
    return respond({ ok: true, message: "Removed from My Collection.", saved: false });
  },
  { limiter: favoriteLimiter },
);
