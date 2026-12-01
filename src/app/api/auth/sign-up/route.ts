import { signUpSchema } from "@/lib/accounts";
import { parseJson, respond, route, signUpLimiter } from "@/lib/server/api";
import { createSession, setSessionCookie } from "@/lib/server/auth";
import { createUser } from "@/lib/server/users";

/** POST /api/auth/sign-up — creates an account and signs the visitor in. */
export const POST = route(
  async (request) => {
    const data = await parseJson(request, signUpSchema);
    if (data.website) return respond({ ok: true, message: "Welcome to Artora." }, 201); // honeypot
    const user = await createUser(data);
    const { token, expires } = await createSession(user.id, request.headers.get("user-agent") ?? "");
    await setSessionCookie(token, expires);
    return respond({ ok: true, message: "Welcome to Artora.", user: { displayName: user.displayName } }, 201);
  },
  { limiter: signUpLimiter },
);
