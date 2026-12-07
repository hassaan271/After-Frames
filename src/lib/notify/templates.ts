import "server-only";
import { siteConfig } from "@config";
import { budget, serviceLabel, timelineLabel } from "@/lib/leads/labels";

const c = siteConfig.colors;
const base = siteConfig.url.replace(/\/$/, "");

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

export type AlertLead = {
  id: string;
  name: string;
  email: string;
  whatsapp: string | null;
  service: string;
  budget_range: string;
  timeline: string;
  description: string;
  score: number;
  country: string | null;
};

/** Dark, on-brand wrapper for emails sent to the studio team. */
function teamLayout(title: string, inner: string) {
  return `<!doctype html><html><body style="margin:0;background:${c.background};font-family:Inter,Segoe UI,Arial,sans-serif;color:${c.foreground}">
<table width="100%" cellpadding="0" cellspacing="0" style="background:${c.background};padding:32px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="padding:0 4px 20px;font-weight:800;letter-spacing:2px;font-size:13px;text-transform:uppercase">
<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${c.accent};margin-right:8px"></span>${esc(siteConfig.name)}</td></tr>
<tr><td style="background:${c.surface};border:1px solid ${c.border};border-radius:16px;padding:28px">
<h1 style="margin:0 0 18px;font-size:24px;line-height:1.2">${title}</h1>${inner}</td></tr>
<tr><td style="padding:18px 4px;color:${c.muted};font-size:12px">Sent automatically by your ${esc(siteConfig.name)} lead system.</td></tr>
</table></td></tr></table></body></html>`;
}

const button = (href: string, label: string, primary = true) =>
  `<a href="${href}" style="display:inline-block;margin:0 8px 8px 0;padding:11px 18px;border-radius:999px;font-weight:600;font-size:14px;text-decoration:none;${
    primary ? `background:${c.accent};color:${c.accentForeground}` : `border:1px solid ${c.border};color:${c.foreground}`
  }">${label}</a>`;

const row = (label: string, value: string) =>
  `<tr><td style="padding:6px 0;color:${c.muted};font-size:13px;width:110px;vertical-align:top">${label}</td><td style="padding:6px 0;font-size:14px">${value}</td></tr>`;

// ── Hot lead alert (to the team) ─────────────────────────────

export function hotLeadAlert(lead: AlertLead) {
  const b = budget(lead.budget_range);
  const wa = lead.whatsapp?.replace(/\D/g, "");
  const subject = `Hot lead (${lead.score}): ${lead.name}, ${serviceLabel(lead.service)}`;
  const html = teamLayout(
    `<span style="background:${c.highlight};color:${c.background};border-radius:999px;padding:3px 10px;font-size:14px;vertical-align:middle">Hot ${lead.score}</span> ${esc(lead.name)}`,
    `<table cellpadding="0" cellspacing="0" style="width:100%;margin-bottom:16px">
${row("Service", esc(serviceLabel(lead.service)))}
${row("Budget", esc(b ? `${b.inr} · ${b.usd}` : lead.budget_range))}
${row("Timeline", esc(timelineLabel(lead.timeline)))}
${row("Email", `<a href="mailto:${esc(lead.email)}" style="color:${c.foreground}">${esc(lead.email)}</a>`)}
${lead.whatsapp ? row("WhatsApp", esc(lead.whatsapp)) : ""}
${lead.country ? row("Country", esc(lead.country)) : ""}
</table>
<p style="margin:0 0 22px;padding:14px;border-radius:12px;background:${c.background};font-size:14px;line-height:1.6;white-space:pre-wrap">${esc(lead.description)}</p>
${button(`${base}/admin/leads`, "Open leads board")}
${wa ? button(`https://wa.me/${wa}`, "WhatsApp them", false) : ""}
${button(`mailto:${esc(lead.email)}`, "Reply by email", false)}
<p style="margin:14px 0 0;color:${c.muted};font-size:13px">Hot leads go cold fast. Replying within the hour wins far more work.</p>`,
  );
  const text = [
    `HOT LEAD (${lead.score}/100): ${lead.name}`,
    `Service: ${serviceLabel(lead.service)}`,
    `Budget: ${b ? `${b.inr} / ${b.usd}` : lead.budget_range}`,
    `Timeline: ${timelineLabel(lead.timeline)}`,
    `Email: ${lead.email}${lead.whatsapp ? ` · WhatsApp: ${lead.whatsapp}` : ""}`,
    "",
    lead.description,
    "",
    `Open the board: ${base}/admin/leads`,
  ].join("\n");
  return { subject, html, text };
}

/** Short one-line alert for WhatsApp. */
export function hotLeadWhatsApp(lead: AlertLead) {
  const b = budget(lead.budget_range);
  return `Hot lead ${lead.score}/100: ${lead.name} wants ${serviceLabel(lead.service)}, budget ${b?.inr ?? lead.budget_range} (${b?.usd ?? ""}), ${timelineLabel(lead.timeline).toLowerCase()}. ${lead.email}${lead.whatsapp ? `, ${lead.whatsapp}` : ""}. ${base}/admin/leads`;
}

// ── Follow-up (to the lead) ──────────────────────────────────

/** Plain, personal-looking email: light background, mostly text. */
export function leadFollowUp(lead: { name: string; service: string }) {
  const f = siteConfig.automation.followUp;
  const firstName = lead.name.trim().split(/\s+/)[0] || "there";
  const service = lead.service === "other" ? "your project" : `your ${serviceLabel(lead.service).toLowerCase()} project`;
  const fill = (s: string) => s.replace(/\{firstName\}/g, firstName).replace(/\{service\}/g, service);
  const paragraphs = f.body.map(fill);
  const wa = siteConfig.contact.whatsapp.replace(/\D/g, "");

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#ffffff;font-family:Inter,Segoe UI,Arial,sans-serif;color:#1a1a1a;font-size:15px;line-height:1.6">
<div style="max-width:560px">
${paragraphs.map((p) => `<p style="margin:0 0 16px">${esc(p)}</p>`).join("\n")}
<p style="margin:0 0 4px">${esc(f.signOff)}</p>
<p style="margin:0;color:#666;font-size:13px"><a href="${base}" style="color:${c.accent}">${esc(base.replace(/^https?:\/\//, ""))}</a> · <a href="https://wa.me/${wa}" style="color:${c.accent}">WhatsApp</a></p>
</div></body></html>`;
  const text = [...paragraphs, "", f.signOff, base, `WhatsApp: https://wa.me/${wa}`].join("\n\n");
  return { subject: f.subject, html, text };
}

// ── Weekly pipeline summary (to the team) ────────────────────

export type WeeklySummary = {
  rangeLabel: string;
  newLeads: number;
  hotLeads: { name: string; score: number; service: string }[];
  won: number;
  lost: number;
  pipeline: { label: string; count: number }[];
  followUpsDue: { name: string; date: string }[];
  autoFollowUpsSent: number;
  projectsDue: { title: string; client: string; due: string }[];
};

export function weeklySummary(d: WeeklySummary) {
  const stat = (label: string, value: string | number, color: string = c.foreground) =>
    `<td style="padding:14px;background:${c.background};border-radius:12px;width:25%"><div style="font-size:26px;font-weight:800;color:${color}">${value}</div><div style="font-size:12px;color:${c.muted}">${label}</div></td>`;
  const list = (title: string, items: string[], empty: string) =>
    `<h2 style="margin:24px 0 8px;font-size:16px">${title}</h2>${
      items.length
        ? `<ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.7">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`
        : `<p style="margin:0;color:${c.muted};font-size:14px">${empty}</p>`
    }`;

  const subject = `Weekly pipeline: ${d.newLeads} new lead${d.newLeads === 1 ? "" : "s"}, ${d.won} won (${d.rangeLabel})`;
  const html = teamLayout(
    `Your week in leads <span style="color:${c.muted};font-size:15px;font-weight:400">${esc(d.rangeLabel)}</span>`,
    `<table cellpadding="0" cellspacing="6" style="width:100%;border-collapse:separate"><tr>
${stat("New leads", d.newLeads)}${stat("Hot (open)", d.hotLeads.length, c.highlight)}${stat("Won", d.won, "#34d399")}${stat("Lost", d.lost, c.muted)}
</tr></table>
<p style="margin:16px 0 0;font-size:14px;color:${c.muted}">Pipeline now: ${d.pipeline.map((p) => `${p.label} <b style="color:${c.foreground}">${p.count}</b>`).join(" · ")}</p>
${list("Hot leads waiting", d.hotLeads.map((l) => `${esc(l.name)}: ${esc(serviceLabel(l.service))} <b style="color:${c.highlight}">${l.score}</b>`), "No open hot leads.")}
${list("Follow-ups due", d.followUpsDue.map((f) => `${esc(f.name)}: ${esc(f.date)}`), "No follow-ups due. Nice.")}
${list("Projects due in the next 7 days", d.projectsDue.map((p) => `${esc(p.title)} for ${esc(p.client)}: due ${esc(p.due)}`), "No project deadlines this week.")}
<p style="margin:20px 0 22px;font-size:13px;color:${c.muted}">Automatic follow-up emails sent this week: ${d.autoFollowUpsSent}</p>
${button(`${base}/admin`, "Open dashboard")}`,
  );
  const text = [
    `Weekly pipeline (${d.rangeLabel})`,
    `New leads: ${d.newLeads} · Hot open: ${d.hotLeads.length} · Won: ${d.won} · Lost: ${d.lost}`,
    `Pipeline: ${d.pipeline.map((p) => `${p.label} ${p.count}`).join(", ")}`,
    "",
    "Hot leads: " + (d.hotLeads.map((l) => `${l.name} (${l.score})`).join(", ") || "none"),
    "Follow-ups due: " + (d.followUpsDue.map((f) => `${f.name} ${f.date}`).join(", ") || "none"),
    "Projects due: " + (d.projectsDue.map((p) => `${p.title} (${p.client}) ${p.due}`).join(", ") || "none"),
    "",
    `${base}/admin`,
  ].join("\n");
  return { subject, html, text };
}
