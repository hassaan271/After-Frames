import "server-only";
import { siteConfig } from "@config";
import { createServiceClient } from "@/lib/supabase/service";
import { isHotScore } from "@/lib/leads/scoring";
import { STATUS_LABELS, LEAD_STATUSES } from "@/lib/leads/types";
import { formatDay, todayInAdminTz } from "@/lib/leads/labels";
import { sendEmail, type SendResult } from "@/lib/notify/email";
import { alertEmailReady, emailReady, notifyEnv, whatsappReady } from "@/lib/notify/env";
import { sendWhatsAppAlert } from "@/lib/notify/whatsapp";
import { hotLeadAlert, hotLeadWhatsApp, leadFollowUp, weeklySummary, type AlertLead } from "@/lib/notify/templates";

const DAY = 24 * 60 * 60 * 1000;
const ALERT_COLUMNS = "id, name, email, whatsapp, service, budget_range, timeline, description, score, country";

function db() {
  const supabase = createServiceClient();
  if (!supabase) throw new Error("SUPABASE_SECRET_KEY is not set");
  return supabase;
}

async function log(entity_id: string, action: string, meta: Record<string, unknown> = {}) {
  await db().from("activity").insert({ entity_type: "lead", entity_id, action, meta, actor_id: null });
}

// ── Hot lead alert ───────────────────────────────────────────

/**
 * Alerts the team about a hot lead by email and WhatsApp. Safe to call twice:
 * the lead is "claimed" first, so only one caller sends.
 */
export async function sendHotLeadAlert(leadId: string) {
  const supabase = db();
  if (!alertEmailReady() && !whatsappReady()) return { skipped: "no alert channel configured" };

  const { data: lead } = await supabase
    .from("leads")
    .update({ hot_alert_sent_at: new Date().toISOString() })
    .eq("id", leadId)
    .is("hot_alert_sent_at", null)
    .select(ALERT_COLUMNS)
    .maybeSingle<AlertLead>();
  if (!lead) return { skipped: "already sent or not found" };
  if (!isHotScore(lead.score)) {
    await supabase.from("leads").update({ hot_alert_sent_at: null }).eq("id", leadId);
    return { skipped: "not hot" };
  }

  const email = hotLeadAlert(lead);
  const [mail, wa] = await Promise.all([
    alertEmailReady()
      ? sendEmail({ to: notifyEnv.alertEmailTo, ...email, replyTo: lead.email, idempotencyKey: `hot-${lead.id}` })
      : Promise.resolve<SendResult>({ ok: false, skipped: true, error: "email off" }),
    sendWhatsAppAlert(hotLeadWhatsApp(lead)),
  ]);

  if (!mail.ok && !wa.ok) {
    // Release the claim so the daily job retries.
    await supabase.from("leads").update({ hot_alert_sent_at: null }).eq("id", leadId);
    console.error("[hot alert] failed:", mail.error, wa.ok ? "" : wa.error);
    return { error: `${mail.error}; ${wa.ok ? "" : wa.error}` };
  }
  await log(lead.id, "hot_alert_sent", { name: lead.name, score: lead.score, email: mail.ok, whatsapp: wa.ok });
  return { sent: { email: mail.ok, whatsapp: wa.ok } };
}

/** Safety net for alerts that didn't go out instantly (e.g. a provider was down). */
export async function retryHotAlerts() {
  const { data, error } = await db()
    .from("leads")
    .select("id")
    .gte("score", siteConfig.scoring.hotThreshold)
    .is("hot_alert_sent_at", null)
    .in("status", ["new", "contacted", "proposal_sent"])
    .gte("created_at", new Date(Date.now() - DAY).toISOString())
    .limit(50);
  if (error) throw new Error(error.message);
  const results = [];
  for (const row of data ?? []) results.push(await sendHotLeadAlert(row.id));
  return { checked: data?.length ?? 0, results };
}

// ── Automatic follow-up ──────────────────────────────────────

/**
 * Emails leads that are still "New", were never contacted, and arrived
 * between followUpAfterDays and followUpMaxAgeDays ago. One email per lead, ever.
 */
export async function runFollowUps() {
  if (!emailReady()) return { skipped: "email not configured" };
  const supabase = db();
  const { followUpAfterDays, followUpMaxAgeDays } = siteConfig.automation;
  const now = Date.now();

  const { data: candidates, error } = await supabase
    .from("leads")
    .select("id, name, email, service")
    .eq("status", "new")
    .is("last_contacted_at", null)
    .is("auto_followup_sent_at", null)
    .lte("created_at", new Date(now - followUpAfterDays * DAY).toISOString())
    .gte("created_at", new Date(now - followUpMaxAgeDays * DAY).toISOString())
    .limit(100);
  if (error) throw new Error(error.message);

  let sent = 0;
  const failures: string[] = [];
  for (const lead of candidates ?? []) {
    // Claim the lead (prevents double sends if two jobs overlap).
    const { data: claimed } = await supabase
      .from("leads")
      .update({ auto_followup_sent_at: new Date().toISOString() })
      .eq("id", lead.id)
      .is("auto_followup_sent_at", null)
      .eq("status", "new")
      .select("id")
      .maybeSingle();
    if (!claimed) continue;

    const res = await sendEmail({ to: lead.email, ...leadFollowUp(lead), idempotencyKey: `followup-${lead.id}` });
    if (!res.ok) {
      await supabase.from("leads").update({ auto_followup_sent_at: null }).eq("id", lead.id);
      failures.push(`${lead.id}: ${res.error}`);
      continue;
    }
    sent++;
    await supabase.from("notes").insert({
      lead_id: lead.id,
      body: `Automatic follow-up email sent ("${siteConfig.automation.followUp.subject}").`,
      author_id: null,
    });
    await log(lead.id, "auto_followup_sent", { name: lead.name });
  }
  return { candidates: candidates?.length ?? 0, sent, failures };
}

// ── Weekly summary ───────────────────────────────────────────

export async function sendWeeklySummary() {
  if (!alertEmailReady()) return { skipped: "alert email not configured" };
  const supabase = db();
  const now = Date.now();
  const since = new Date(now - 7 * DAY).toISOString();
  const today = todayInAdminTz(new Date(now));
  const in7 = todayInAdminTz(new Date(now + 7 * DAY));

  const [leadsRes, changedRes, followRes, projectsRes] = await Promise.all([
    supabase.from("leads").select("id, name, score, service, status, follow_up_at, created_at").limit(10000),
    supabase.from("activity").select("entity_id, meta").eq("action", "status_changed").gte("created_at", since),
    supabase.from("activity").select("id", { count: "exact", head: true }).eq("action", "auto_followup_sent").gte("created_at", since),
    supabase
      .from("projects")
      .select("title, due_date, status, clients(name)")
      .gte("due_date", today)
      .lte("due_date", in7)
      .not("status", "in", "(delivered,cancelled)"),
  ]);
  if (leadsRes.error) throw new Error(leadsRes.error.message);
  const leads = leadsRes.data ?? [];
  const open = leads.filter((l) => l.status !== "won" && l.status !== "lost");
  const movedTo = (s: string) =>
    new Set((changedRes.data ?? []).filter((a) => (a.meta as { to?: string })?.to === s).map((a) => a.entity_id)).size;

  const start = new Date(now - 6 * DAY);
  const fmt = (d: Date) => formatDay(todayInAdminTz(d));
  type ProjectRow = { title: string; due_date: string; clients: { name: string } | { name: string }[] | null };

  const email = weeklySummary({
    rangeLabel: `${fmt(start)} – ${fmt(new Date(now))}`,
    newLeads: leads.filter((l) => l.created_at >= since).length,
    hotLeads: open
      .filter((l) => isHotScore(l.score))
      .sort((a, b) => b.score - a.score)
      .slice(0, 8),
    won: movedTo("won"),
    lost: movedTo("lost"),
    pipeline: LEAD_STATUSES.map((s) => ({ label: STATUS_LABELS[s], count: leads.filter((l) => l.status === s).length })),
    followUpsDue: open
      .filter((l) => l.follow_up_at && l.follow_up_at <= in7)
      .sort((a, b) => a.follow_up_at!.localeCompare(b.follow_up_at!))
      .slice(0, 10)
      .map((l) => ({ name: l.name, date: (l.follow_up_at! < today ? "overdue, " : "") + formatDay(l.follow_up_at!) })),
    autoFollowUpsSent: followRes.count ?? 0,
    projectsDue: ((projectsRes.data ?? []) as unknown as ProjectRow[]).map((p) => ({
      title: p.title,
      client: (Array.isArray(p.clients) ? p.clients[0]?.name : p.clients?.name) ?? "client",
      due: formatDay(p.due_date),
    })),
  });

  const res = await sendEmail({ to: notifyEnv.alertEmailTo, ...email, idempotencyKey: `weekly-${today}` });
  return res.ok ? { sent: true } : { error: res.error };
}
