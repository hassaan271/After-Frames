import { isAuthorizedCron } from "@/lib/automations/cron-auth";
import { retryHotAlerts, runFollowUps } from "@/lib/automations/jobs";

export const maxDuration = 60;

/** Daily job: automatic follow-ups + retry any hot-lead alerts that didn't go out. */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) return new Response("Unauthorized", { status: 401 });
  try {
    const [followUps, hotAlerts] = await Promise.all([runFollowUps(), retryHotAlerts()]);
    return Response.json({ ok: true, followUps, hotAlerts });
  } catch (e) {
    console.error("[cron daily]", e);
    return Response.json({ ok: false, error: e instanceof Error ? e.message : "failed" }, { status: 500 });
  }
}
