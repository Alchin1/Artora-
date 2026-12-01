import { connection } from "next/server";
import { handleHealth } from "@/lib/server/handlers";

/** GET /api/health — reports whether form storage is reachable. */
export async function GET() {
  await connection(); // always run at request time
  return handleHealth();
}
