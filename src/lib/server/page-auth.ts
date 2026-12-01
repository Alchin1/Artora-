import "server-only";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "./auth";

/** For pages that need a signed-in member: sends visitors to sign in, then back. */
export async function requirePageUser(returnTo: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  return user;
}

/** Administrator-only pages are hidden (404) from everyone else. */
export async function requirePageAdmin(returnTo: string) {
  const user = await requirePageUser(returnTo);
  if (!user.isAdmin) notFound();
  return user;
}
