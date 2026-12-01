import { signInSchema } from "@/lib/accounts";
import { authLimiter, parseJson, respond, route } from "@/lib/server/api";
import { createSession, setSessionCookie } from "@/lib/server/auth";
import { authenticate } from "@/lib/server/users";

/** POST /api/auth/sign-in — checks credentials and starts a session. */
export const POST = route(
  async (request) => {
    const { email, password } = await parseJson(request, signInSchema);
    const user = await authenticate(email, password);
    // One message for both cases so accounts can't be enumerated.
    if (!user) return respond({ ok: false, message: "That email and password don't match an account." }, 401);
    const { token, expires } = await createSession(user.id, request.headers.get("user-agent") ?? "");
    await setSessionCookie(token, expires);
    return respond({ ok: true, message: "Welcome back.", user: { displayName: user.displayName } });
  },
  { limiter: authLimiter },
);
