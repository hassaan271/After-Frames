import "server-only";
import { siteConfig } from "@config";
import { requireAdmin } from "@/lib/auth";
import { STATUS_LABELS, type LeadStatus } from "@/lib/leads/types";
import { todayInAdminTz } from "@/lib/leads/labels";
import { alertEmailReady, emailReady, notifyEnv, whatsappReady } from "@/lib/notify/env";

type LeadLite = {
  id: string;
  name: string;
  score: number;
  status: LeadStatus;
  created_at: string;
  follow_up_at: string | null;
  service: string;
};
type ActivityRow = {
  id: number;
  created_at: string;
  entity_type: string;
  entity_id: string;
  action: string;
  meta: Record<string, string | number | boolean | null>;
};

export type ActivityItem = { id: number; text: string; href: string | null; ago: string; score?: number };

const tz = siteConfig.adminTimeZone;
const monthOf = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(iso)).slice(0, 7);

function timeAgo(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d < 30 ? `${d}d ago` : `${Math.round(d / 30)}mo ago`;
}

export async function getDashboard() {
  const { supabase } = await requireAdmin();
  const [leadsRes, clientsRes, portfolioRes, activityRes] = await Promise.all([
    supabase.from("leads").select("id, name, score, status, created_at, follow_up_at, service").limit(10000),
    supabase.from("clients").select("id, name, status"),
    supabase.from("portfolio_items").select("id", { count: "exact", head: true }).eq("is_published", true),
    supabase
      .from("activity")
      .select("id, created_at, entity_type, entity_id, action, meta")
      .order("created_at", { ascending: false })
      .limit(15),
  ]);
  const err = leadsRes.error ?? clientsRes.error ?? activityRes.error;
  if (err) throw new Error(`Could not load dashboard: ${err.message}`);

  const leads = (leadsRes.data ?? []) as LeadLite[];
  const clients = (clientsRes.data ?? []) as { id: string; name: string; status: string }[];
  const now = Date.now();
  const today = todayInAdminTz(new Date(now));
  const thisMonth = today.slice(0, 7);
  const [y, m] = thisMonth.split("-").map(Number);
  const lastMonth = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const hotThreshold = siteConfig.scoring.hotThreshold;
  const isOpen = (l: LeadLite) => l.status !== "won" && l.status !== "lost";

  const won = leads.filter((l) => l.status === "won").length;
  const lost = leads.filter((l) => l.status === "lost").length;
  const hotLeads = leads.filter((l) => isOpen(l) && l.score >= hotThreshold).sort((a, b) => b.score - a.score);

  const leadNames = new Map(leads.map((l) => [l.id, l.name]));
  const clientNames = new Map(clients.map((c) => [c.id, c.name]));

  const activity: ActivityItem[] = ((activityRes.data ?? []) as ActivityRow[]).map((a) => {
    const meta = a.meta ?? {};
    const name = String(meta.name ?? leadNames.get(a.entity_id) ?? clientNames.get(a.entity_id) ?? "a record");
    const title = String(meta.title ?? "an item");
    const ago = timeAgo(a.created_at, now);
    const base = { id: a.id, ago };
    switch (`${a.entity_type}:${a.action}`) {
      case "lead:created":
        return { ...base, text: `New enquiry from ${name}`, href: "/admin/leads", score: Number(meta.score ?? 0) };
      case "lead:status_changed":
        return { ...base, text: `${name} moved to ${STATUS_LABELS[meta.to as LeadStatus] ?? meta.to}`, href: "/admin/leads" };
      case "lead:note_added":
        return { ...base, text: `Note added on lead ${leadNames.get(a.entity_id) ?? ""}`.trim(), href: "/admin/leads" };
      case "lead:hot_alert_sent":
        return { ...base, text: `Hot-lead alert sent for ${name}`, href: "/admin/leads" };
      case "lead:auto_followup_sent":
        return { ...base, text: `Automatic follow-up emailed to ${name}`, href: "/admin/leads" };
      case "client:converted":
        return { ...base, text: `${name} became a client`, href: `/admin/clients/${a.entity_id}` };
      case "client:created":
        return { ...base, text: `Client ${name} added`, href: `/admin/clients/${a.entity_id}` };
      case "client:note_added":
        return { ...base, text: `Note added on client ${clientNames.get(a.entity_id) ?? ""}`.trim(), href: `/admin/clients/${a.entity_id}` };
      case "project:created":
        return { ...base, text: `Project “${title}” added`, href: meta.client_id ? `/admin/clients/${meta.client_id}` : null };
      case "portfolio_item:deleted":
        return { ...base, text: `“${title}” deleted from portfolio`, href: null };
      default:
        if (a.entity_type === "portfolio_item") {
          return { ...base, text: `“${title}” ${a.action}`, href: `/admin/portfolio/${a.entity_id}` };
        }
        return { ...base, text: `${a.entity_type} ${a.action}`, href: null };
    }
  });

  return {
    today,
    newThisMonth: leads.filter((l) => monthOf(l.created_at) === thisMonth).length,
    newLastMonth: leads.filter((l) => monthOf(l.created_at) === lastMonth).length,
    hotCount: hotLeads.length,
    hotLeads: hotLeads.slice(0, 5),
    conversion: leads.length ? won / leads.length : 0,
    winRate: won + lost ? won / (won + lost) : null,
    won,
    totalLeads: leads.length,
    activeClients: clients.filter((c) => c.status === "active").length,
    publishedItems: portfolioRes.count ?? 0,
    pipeline: (["new", "contacted", "proposal_sent", "won", "lost"] as const).map((s) => ({
      status: s,
      label: STATUS_LABELS[s],
      count: leads.filter((l) => l.status === s).length,
    })),
    followUps: leads
      .filter((l) => isOpen(l) && l.follow_up_at && l.follow_up_at <= today)
      .sort((a, b) => a.follow_up_at!.localeCompare(b.follow_up_at!))
      .slice(0, 8),
    activity,
    automations: [
      { label: "Hot-lead email alerts", on: alertEmailReady(), detail: alertEmailReady() ? `to ${notifyEnv.alertEmailTo.join(", ")}` : "Set RESEND_API_KEY, EMAIL_FROM, ALERT_EMAIL_TO" },
      { label: "Hot-lead WhatsApp alerts", on: whatsappReady(), detail: whatsappReady() ? (notifyEnv.whatsappTemplate ? `template "${notifyEnv.whatsappTemplate}"` : "free-text (24h window only)") : "Set WHATSAPP_* variables" },
      { label: `Auto follow-up after ${siteConfig.automation.followUpAfterDays} days`, on: emailReady() && Boolean(notifyEnv.cronSecret), detail: notifyEnv.cronSecret ? "Daily at 10:00 IST" : "Set CRON_SECRET and deploy to Vercel" },
      { label: "Weekly summary email", on: alertEmailReady() && Boolean(notifyEnv.cronSecret), detail: notifyEnv.cronSecret ? "Mondays at 09:00 IST" : "Set CRON_SECRET and deploy to Vercel" },
    ],
  };
}
