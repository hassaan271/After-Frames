import { isAuthorizedCron } from "@/lib/automations/cron-auth";
import { sendWeeklySummary } from "@/lib/automations/jobs";

export const maxDuration = 60;

/** Monday morning: weekly pipeline summary email to the team. */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) return new Response("Unauthorized", { status: 401 });
  try {
    return Response.json({ ok: true, summary: await sendWeeklySummary() });
  } catch (e) {
    console.error("[cron weekly]", e);
    return Response.json({ ok: false, error: e instanceof Error ? e.message : "failed" }, { status: 500 });
  }
}
