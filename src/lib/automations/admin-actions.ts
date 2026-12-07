"use server";

import { fail, ok, withAdmin, type Result } from "@/lib/admin/action-utils";
import { sendEmail } from "@/lib/notify/email";
import { alertEmailReady, notifyEnv } from "@/lib/notify/env";
import { sendWhatsAppAlert } from "@/lib/notify/whatsapp";
import { hotLeadAlert, hotLeadWhatsApp } from "@/lib/notify/templates";
import { runFollowUps, sendWeeklySummary } from "./jobs";

const sample = {
  id: "test",
  name: "Test Lead",
  email: "test@example.com",
  whatsapp: "+919876543210",
  service: "websites",
  budget_range: "large",
  timeline: "asap",
  description: "This is a test alert from your admin dashboard. If you can read this, alerts work.",
  score: 95,
  country: "IN",
};

/** Sends a sample hot-lead alert to the configured email + WhatsApp. */
export async function sendTestAlert(): Promise<Result<string>> {
  return withAdmin(async () => {
    const lines: string[] = [];
    if (alertEmailReady()) {
      const t = hotLeadAlert(sample);
      const r = await sendEmail({ to: notifyEnv.alertEmailTo, ...t, subject: `[TEST] ${t.subject}` });
      lines.push(r.ok ? `Email sent to ${notifyEnv.alertEmailTo.join(", ")}` : `Email failed: ${r.error}`);
    } else lines.push("Email: not configured");
    const w = await sendWhatsAppAlert(`[TEST] ${hotLeadWhatsApp(sample)}`);
    lines.push(w.ok ? "WhatsApp sent" : `WhatsApp: ${w.error}`);
    return ok(lines.join(" · "));
  });
}

export async function runFollowUpsNow(): Promise<Result<string>> {
  return withAdmin(async () => {
    const r = await runFollowUps();
    if ("skipped" in r) return fail(`Skipped: ${r.skipped}`);
    return ok(`${r.sent} follow-up email${r.sent === 1 ? "" : "s"} sent (${r.candidates} due)${r.failures.length ? `, ${r.failures.length} failed` : ""}`);
  });
}

export async function sendWeeklySummaryNow(): Promise<Result<string>> {
  return withAdmin(async () => {
    const r = await sendWeeklySummary();
    if ("skipped" in r) return fail(`Skipped: ${r.skipped}`);
    return "error" in r && r.error ? fail(r.error) : ok(`Weekly summary sent to ${notifyEnv.alertEmailTo.join(", ")}`);
  });
}
