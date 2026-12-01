import { handleNewsletter } from "@/lib/server/handlers";

/** POST /api/newsletter — adds an email address to the newsletter list. */
export function POST(request: Request) {
  return handleNewsletter(request);
}
