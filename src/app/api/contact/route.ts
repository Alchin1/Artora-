import { handleContact } from "@/lib/server/handlers";

/** POST /api/contact — validates and stores a contact message. */
export function POST(request: Request) {
  return handleContact(request);
}
