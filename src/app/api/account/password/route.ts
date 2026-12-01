import { passwordChangeSchema } from "@/lib/accounts";
import { authLimiter, parseJson, respond, route } from "@/lib/server/api";
import { getSessionToken, requireUser, sessionIdForToken } from "@/lib/server/auth";
import { changePassword } from "@/lib/server/users";

/** POST /api/account/password — changes the password and signs out other devices. */
export const POST = route(
  async (request) => {
    const user = await requireUser();
    const { currentPassword, newPassword } = await parseJson(request, passwordChangeSchema);
    const token = await getSessionToken();
    await changePassword(user.id, currentPassword, newPassword, token ? sessionIdForToken(token) : undefined);
    return respond({ ok: true, message: "Your password has been changed. Other devices have been signed out." });
  },
  { limiter: authLimiter },
);
