import { deleteAccountSchema, profileSchema } from "@/lib/accounts";
import { authLimiter, parseJson, respond, route } from "@/lib/server/api";
import { clearSessionCookie, requireUser } from "@/lib/server/auth";
import { deleteAccount, updateProfile } from "@/lib/server/users";

/** PATCH /api/account — updates the signed-in user's profile. */
export const PATCH = route(async (request) => {
  const user = await requireUser();
  const data = await parseJson(request, profileSchema);
  const updated = await updateProfile(user.id, data);
  return respond({ ok: true, message: "Your profile has been saved.", user: { displayName: updated.displayName } });
});

/** DELETE /api/account — permanently deletes the account after re-entering the password. */
export const DELETE = route(
  async (request) => {
    const user = await requireUser();
    const { password } = await parseJson(request, deleteAccountSchema);
    await deleteAccount(user.id, password);
    await clearSessionCookie();
    return respond({ ok: true, message: "Your account and artworks have been deleted." });
  },
  { limiter: authLimiter },
);
