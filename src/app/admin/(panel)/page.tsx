import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getDashboard } from "@/lib/dashboard/queries";
import { formatDay, serviceLabel } from "@/lib/leads/labels";
import { ScoreBadge } from "@/components/admin/ScoreBadge";
import { AutomationsPanel } from "@/components/admin/AutomationsPanel";
import { AdminHeader, AdminSkeleton } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

const pct = (n: number) => `${Math.round(n * 100)}%`;
const barColor: Record<string, string> = {
  new: "bg-accent",
  contacted: "bg-highlight",
  proposal_sent: "bg-highlight/60",
  won: "bg-emerald-400",
  lost: "bg-muted/40",
};

async function Dashboard() {
  const d = await getDashboard();
  const delta = d.newThisMonth - d.newLastMonth;
  const pipelineTotal = d.pipeline.reduce((s, p) => s + p.count, 0);

  return (
    <div className="flex flex-1 flex-col">
      <AdminHeader title="Dashboard" subtitle={`${d.totalLeads} leads · ${d.activeClients} active clients · ${d.publishedItems} published projects`} />

      <div className="space-y-6 px-4 py-6 sm:px-6">
        {/* KPIs */}
        <section className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="New leads this month" value={String(d.newThisMonth)}
            note={d.newLastMonth || d.newThisMonth ? `${delta >= 0 ? "+" : ""}${delta} vs last month (${d.newLastMonth})` : "No leads yet"}
            noteTone={delta > 0 ? "good" : delta < 0 ? "bad" : undefined} />
          <Kpi label="Hot leads (open)" value={String(d.hotCount)} valueClass="text-highlight" note="Score 80+, not yet won or lost" href="/admin/leads" />
          <Kpi label="Conversion rate" value={pct(d.conversion)}
            note={`${d.won} won of ${d.totalLeads} leads${d.winRate !== null ? ` · ${pct(d.winRate)} of closed deals` : ""}`} />
          <Kpi label="Active clients" value={String(d.activeClients)} note="Clients with status Active" href="/admin/clients" />
        </section>

        {/* Pipeline */}
        <section className="rounded-2xl border border-line p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Pipeline</h2>
            <Link href="/admin/leads" className="text-sm text-muted hover:text-fg">Open board →</Link>
          </div>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-surface">
            {pipelineTotal > 0 && d.pipeline.map((p) =>
              p.count ? <div key={p.status} className={barColor[p.status]} style={{ width: `${(p.count / pipelineTotal) * 100}%` }} title={`${p.label}: ${p.count}`} /> : null,
            )}
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
            {d.pipeline.map((p) => (
              <li key={p.status} className="flex items-center gap-2">
                <span className={cn("size-2.5 rounded-full", barColor[p.status])} />
                <span className="text-muted">{p.label}</span>
                <span className="ml-auto font-semibold tabular-nums sm:ml-0">{p.count}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-6 xl:grid-cols-2">
          <div className="space-y-6">
            <Panel title="Follow-ups due" empty="Nothing due. You're all caught up." count={d.followUps.length}>
              {d.followUps.map((l) => (
                <Row key={l.id} href="/admin/leads" title={l.name} sub={serviceLabel(l.service)}
                  right={<span className={cn("text-xs font-semibold", l.follow_up_at! < d.today ? "text-accent" : "text-highlight")}>
                    {l.follow_up_at! < d.today ? "Overdue · " : "Today · "}{formatDay(l.follow_up_at!)}</span>} />
              ))}
            </Panel>
            <Panel title="Hottest open leads" empty="No hot leads right now." count={d.hotLeads.length}>
              {d.hotLeads.map((l) => (
                <Row key={l.id} href="/admin/leads" title={l.name} sub={serviceLabel(l.service)} right={<ScoreBadge score={l.score} />} />
              ))}
            </Panel>
          </div>
          <div className="space-y-6">
          <AutomationsPanel status={d.automations} />
          <Panel title="Recent activity" empty="Activity will appear here as leads come in." count={d.activity.length}>
            {d.activity.map((a) => (
              <Row key={a.id} href={a.href} title={a.text} sub={a.ago}
                right={a.score !== undefined ? <ScoreBadge score={a.score} /> : null} />
            ))}
          </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, note, href, valueClass, noteTone }: {
  label: string; value: string; note: string; href?: string; valueClass?: string; noteTone?: "good" | "bad";
}) {
  const body = (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">{label}</p>
      <p className={cn("mt-3 font-display text-5xl font-bold tracking-tight tabular-nums", valueClass)}>{value}</p>
      <p className={cn("mt-2 text-sm text-muted", noteTone === "good" && "text-emerald-300", noteTone === "bad" && "text-accent")}>{note}</p>
    </>
  );
  return href ? (
    <Link href={href} className="block bg-bg p-6 transition-colors hover:bg-surface">{body}</Link>
  ) : (
    <div className="bg-bg p-6">{body}</div>
  );
}

function Panel({ title, count, empty, children }: { title: string; count: number; empty: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line">
      <h2 className="border-b border-line px-5 py-4 font-display text-lg font-semibold">{title}</h2>
      {count === 0 ? <p className="px-5 py-8 text-sm text-muted">{empty}</p> : <ul className="divide-y divide-line">{children}</ul>}
    </section>
  );
}

function Row({ href, title, sub, right }: { href: string | null; title: string; sub: string; right?: React.ReactNode }) {
  const inner = (
    <>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{title}</p>
        <p className="text-xs text-muted">{sub}</p>
      </div>
      {right}
    </>
  );
  const cls = "flex items-center justify-between gap-4 px-5 py-3";
  return <li>{href ? <Link href={href} className={cn(cls, "transition-colors hover:bg-surface")}>{inner}</Link> : <div className={cls}>{inner}</div>}</li>;
}
