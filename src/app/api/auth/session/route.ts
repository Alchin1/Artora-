import { connection } from "next/server";
import { respond, route } from "@/lib/server/api";
import { getCurrentUser } from "@/lib/server/auth";

/** GET /api/auth/session — who is signed in (used by the navigation bar). */
export const GET = route(async () => {
  await connection();
  const user = await getCurrentUser();
  return respond({
    user: user ? { displayName: user.displayName, isAdmin: user.isAdmin } : null,
  });
});
