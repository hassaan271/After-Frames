"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { motion } from "motion/react";
import { siteConfig } from "@config";
import { LEAD_STATUSES, STATUS_LABELS, type Lead, type LeadStatus } from "@/lib/leads/types";
import { markContacted, updateLeadDetails } from "@/lib/leads/admin-actions";
import { convertLeadToClient } from "@/lib/clients/actions";
import { NotesPanel } from "./NotesPanel";
import { budget, formatDate, formatDateTime, serviceLabel, timelineLabel } from "@/lib/leads/labels";
import { ScoreBadge } from "./ScoreBadge";
import { cn } from "@/lib/utils";

const field =
  "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none";

function addDays(day: string, n: number) {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

export function LeadDrawer({
  lead,
  today,
  onClose,
  onMove,
  onPatch,
}: {
  lead: Lead;
  today: string;
  onClose: () => void;
  onMove: (status: LeadStatus) => void;
  onPatch: (patch: Partial<Lead>) => void;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { scoring } = siteConfig;
  const b = budget(lead.budget_range);
  const whatsapp = lead.whatsapp?.replace(/\D/g, "");

  // Close on Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  /** Optimistic detail update with rollback. */
  const saveDetails = (patch: { follow_up_at?: string | null; lost_reason?: string | null }) => {
    const before = { follow_up_at: lead.follow_up_at, lost_reason: lead.lost_reason };
    onPatch(patch);
    setError(null);
    startTransition(async () => {
      const res = await updateLeadDetails({ id: lead.id, ...patch });
      if (!res.ok) {
        onPatch(before);
        setError(res.error);
      }
    });
  };

  const convert = () =>
    startTransition(async () => {
      const res = await convertLeadToClient(lead.id);
      if (res.ok) {
        onPatch({ client_id: res.data });
        router.push(`/admin/clients/${res.data}`);
      } else setError(res.error);
    });

  const contacted = () =>
    startTransition(async () => {
      const res = await markContacted(lead.id);
      if (res.ok) onPatch({ last_contacted_at: res.data });
      else setError(res.error);
    });

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="lead-title">
      <motion.button
        type="button"
        aria-label="Close"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0 bg-bg/70 backdrop-blur-sm"
      />
      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 40 }}
        className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-line bg-bg"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-bg/95 px-6 py-5 backdrop-blur">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <h2 id="lead-title" className="truncate font-display text-2xl font-bold tracking-tight">{lead.name}</h2>
              <ScoreBadge score={lead.score} size="lg" />
            </div>
            <p className="mt-1 text-sm text-muted">
              {serviceLabel(lead.service)} · received {formatDateTime(lead.created_at)}
              {lead.country ? ` · ${lead.country}` : ""}
            </p>
          </div>
          <button type="button" onClick={onClose} className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full hover:bg-surface-raised" aria-label="Close">
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M3 3l10 10M13 3L3 13" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="space-y-8 px-6 py-6">
          {error && <p role="alert" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">{error}</p>}

          {/* Status + contact */}
          <section className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-muted">Stage</span>
              <select value={lead.status} onChange={(e) => onMove(e.target.value as LeadStatus)} className={field}>
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
            </label>
            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-muted">Contact</span>
              <div className="flex flex-wrap gap-2">
                <a href={`mailto:${lead.email}`} className="rounded-full border border-line px-3 py-2 text-sm hover:border-fg">Email</a>
                {whatsapp && (
                  <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line px-3 py-2 text-sm hover:border-fg">
                    WhatsApp
                  </a>
                )}
                <button type="button" onClick={contacted} disabled={pending} className="rounded-full border border-line px-3 py-2 text-sm hover:border-fg disabled:opacity-50">
                  Mark contacted
                </button>
              </div>
            </div>
            <p className="text-sm sm:col-span-2">
              <span className="select-all">{lead.email}</span>
              {lead.whatsapp && <span className="ml-3 select-all text-muted">{lead.whatsapp}</span>}
              <span className="mt-1 block text-xs text-muted">
                Last contacted: {lead.last_contacted_at ? formatDateTime(lead.last_contacted_at) : "never"}
              </span>
            </p>
          </section>

          {lead.status === "won" && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/5 p-4">
              <p className="text-sm">
                {lead.client_id ? "This lead is now a client." : "Won! Turn this lead into a client to track projects."}
              </p>
              {lead.client_id ? (
                <Link href={`/admin/clients/${lead.client_id}`} className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-fg">
                  Open client →
                </Link>
              ) : (
                <button type="button" onClick={convert} disabled={pending}
                  className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-fg hover:bg-accent-hover disabled:opacity-50">
                  {pending ? "Converting…" : "Convert to client"}
                </button>
              )}
            </section>
          )}

          {lead.status === "lost" && (
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-muted">Lost reason</span>
              <input
                defaultValue={lead.lost_reason ?? ""}
                placeholder="Budget too low, went with another agency…"
                onBlur={(e) => {
                  const v = e.target.value.trim() || null;
                  if (v !== lead.lost_reason) saveDetails({ lost_reason: v });
                }}
                className={field}
              />
            </label>
          )}

          {/* Follow-up */}
          <section>
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-muted">Follow-up date</span>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={lead.follow_up_at ?? ""}
                onChange={(e) => saveDetails({ follow_up_at: e.target.value || null })}
                className={cn(field, "w-auto [color-scheme:dark]")}
              />
              {[
                { label: "Tomorrow", days: 1 },
                { label: "+2 days", days: 2 },
                { label: "+1 week", days: 7 },
              ].map((q) => (
                <button key={q.label} type="button" onClick={() => saveDetails({ follow_up_at: addDays(today, q.days) })}
                  className="rounded-full border border-line px-3 py-2 text-xs hover:border-fg">
                  {q.label}
                </button>
              ))}
              {lead.follow_up_at && (
                <button type="button" onClick={() => saveDetails({ follow_up_at: null })} className="px-2 py-2 text-xs text-muted hover:text-fg">
                  Clear
                </button>
              )}
            </div>
          </section>

          {/* Score breakdown */}
          <section className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">Lead score</span>
              <span className="font-display text-3xl font-bold tabular-nums">
                {lead.score}<span className="text-base font-medium text-muted">/100</span>
              </span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-raised">
              <div
                className={cn("h-full rounded-full", lead.score >= scoring.hotThreshold ? "bg-highlight" : "bg-accent")}
                style={{ width: `${lead.score}%` }}
              />
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">
                  Budget: {b ? `${b.inr} · ${b.usd}` : lead.budget_range}
                </dt>
                <dd className="shrink-0 tabular-nums">
                  {lead.budget_score} × {scoring.budgetWeight} = {Math.round(lead.budget_score * scoring.budgetWeight * 10) / 10}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Timeline: {timelineLabel(lead.timeline)}</dt>
                <dd className="shrink-0 tabular-nums">
                  {lead.timeline_score} × {scoring.timelineWeight} = {Math.round(lead.timeline_score * scoring.timelineWeight * 10) / 10}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-muted">Leads scoring {scoring.hotThreshold} or more are marked Hot.</p>
          </section>

          {/* Brief */}
          <section>
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-muted">Project description</span>
            <p className="whitespace-pre-wrap text-pretty leading-relaxed">{lead.description}</p>
            {Object.values(lead.source ?? {}).some(Boolean) && (
              <p className="mt-3 text-xs text-muted">
                Source:{" "}
                {Object.entries(lead.source)
                  .filter(([, v]) => v)
                  .map(([k, v]) => `${k.replace("utm_", "")}: ${v}`)
                  .join(" · ")}
              </p>
            )}
          </section>

          <NotesPanel parent={{ type: "lead", id: lead.id }} />

          <p className="border-t border-line pt-4 text-xs text-muted">
            Created {formatDate(lead.created_at, true)} · Stage changed {formatDateTime(lead.status_changed_at)}
          </p>
        </div>
      </motion.aside>
    </div>
  );
}
