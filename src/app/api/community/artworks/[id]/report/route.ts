import { reportSchema } from "@/lib/accounts";
import { parseJson, reportLimiter, respond, route } from "@/lib/server/api";
import { getCurrentUser } from "@/lib/server/auth";
import { getWork, reportWork } from "@/lib/server/community";
import { clientIp, hashIp } from "@/lib/server/http";

const THANKS = "Your report has been received. Works reported by several visitors are hidden automatically.";

/**
 * POST /api/community/artworks/:id/report — anyone may report a published work.
 * Each visitor (member account, or hashed IP for guests) counts once per work.
 */
export const POST = route<RouteContext<"/api/community/artworks/[id]/report">>(
  async (request, { params }) => {
    const { id } = await params;
    const { reason, details, website } = await parseJson(request, reportSchema);
    if (website) return respond({ ok: true, message: THANKS }); // honeypot
    const viewer = await getCurrentUser();
    const work = /^\d+$/.test(id) ? await getWork(id) : null;
    // Reporting your own work does nothing.
    if (work && viewer && work.userId === viewer.id) return respond({ ok: true, message: THANKS });
    const reporterKey = viewer ? `user:${viewer.id}` : `ip:${hashIp(clientIp(request))}`;
    await reportWork(id, reporterKey, reason, details);
    return respond({ ok: true, message: THANKS });
  },
  { limiter: reportLimiter },
);
