import { respond, route } from "@/lib/server/api";
import { clearSessionCookie, deleteSession, getSessionToken } from "@/lib/server/auth";

/** POST /api/auth/sign-out — ends the current session. */
export const POST = route(async () => {
  await deleteSession(await getSessionToken());
  await clearSessionCookie();
  return respond({ ok: true, message: "You're signed out." });
});
