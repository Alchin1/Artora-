import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser } from "./auth";

/** For pages that need a signed-in member: sends visitors to sign in, then back. */
export async function requirePageUser(returnTo: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  return user;
}
