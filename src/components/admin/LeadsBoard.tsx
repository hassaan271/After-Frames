"use client";

import { useMemo, useState, useTransition, type DragEvent } from "react";
import { siteConfig } from "@config";
import { LEAD_STATUSES, STATUS_LABELS, type Lead, type LeadStatus } from "@/lib/leads/types";
import { moveLead } from "@/lib/leads/admin-actions";
import { LeadCard } from "./LeadCard";
import { LeadDrawer } from "./LeadDrawer";
import { cn } from "@/lib/utils";

type DropTarget = { status: LeadStatus; beforeId: string | null } | null;

const byPosition = (a: Lead, b: Lead) =>
  a.position - b.position || b.created_at.localeCompare(a.created_at);

/** Position for a card dropped into `list` before `beforeId` (or at the end). */
function positionFor(list: Lead[], beforeId: string | null) {
  if (!list.length) return 0;
  if (!beforeId) return list[list.length - 1].position + 1;
  const i = list.findIndex((l) => l.id === beforeId);
  if (i <= 0) return list[0].position - 1;
  return (list[i - 1].position + list[i].position) / 2;
}

export function LeadsBoard({ initialLeads, today }: { initialLeads: Lead[]; today: string }) {
  const [leads, setLeads] = useState(initialLeads);
  const [openId, setOpenId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [drop, setDrop] = useState<DropTarget>(null);
  const [query, setQuery] = useState("");
  const [hotOnly, setHotOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const hot = siteConfig.scoring.hotThreshold;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter(
      (l) =>
        (!hotOnly || l.score >= hot) &&
        (!q || [l.name, l.email, l.whatsapp ?? "", l.description].some((v) => v.toLowerCase().includes(q))),
    );
  }, [leads, query, hotOnly, hot]);

  const columns = useMemo(() => {
    const map = Object.fromEntries(LEAD_STATUSES.map((s) => [s, [] as Lead[]])) as Record<LeadStatus, Lead[]>;
    for (const l of visible) map[l.status].push(l);
    for (const s of LEAD_STATUSES) map[s].sort(byPosition);
    return map;
  }, [visible]);

  const stats = useMemo(() => {
    const open = leads.filter((l) => l.status !== "won" && l.status !== "lost");
    return {
      total: leads.length,
      hot: open.filter((l) => l.score >= hot).length,
      due: open.filter((l) => l.follow_up_at && l.follow_up_at <= today).length,
      won: leads.filter((l) => l.status === "won").length,
    };
  }, [leads, hot, today]);

  /** Local update helper shared with the drawer. */
  const patchLead = (id: string, patch: Partial<Lead>) =>
    setLeads((all) => all.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  /** Optimistically move a lead, then persist; roll back on failure. */
  const move = (id: string, status: LeadStatus, beforeId: string | null) => {
    const lead = leads.find((l) => l.id === id);
    if (!lead) return;
    const target = leads.filter((l) => l.status === status && l.id !== id).sort(byPosition);
    const position = positionFor(target, beforeId);
    if (lead.status === status && lead.position === position) return;

    const previous = { status: lead.status, position: lead.position };
    patchLead(id, { status, position });
    setError(null);
    startTransition(async () => {
      const res = await moveLead({ id, status, position });
      if (!res.ok) {
        patchLead(id, previous);
        setError(`Couldn't move ${lead.name}: ${res.error}`);
      }
    });
  };

  const onDragStart = (id: string) => (e: DragEvent) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", id);
    setDragId(id);
  };
  const endDrag = () => {
    setDragId(null);
    setDrop(null);
  };
  const onDrop = (status: LeadStatus) => (e: DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || dragId;
    if (id) move(id, status, drop?.status === status ? drop.beforeId : null);
    endDrag();
  };

  const openLead = leads.find((l) => l.id === openId) ?? null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 border-b border-line px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Leads</h1>
          <p className="mt-1 text-sm text-muted">
            {stats.total} total · <span className="text-highlight">{stats.hot} hot</span> ·{" "}
            <span className={stats.due ? "text-accent" : ""}>{stats.due} follow-ups due</span> · {stats.won} won
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, phone…"
            aria-label="Search leads"
            className="w-full rounded-full border border-line bg-surface px-4 py-2 text-sm placeholder:text-muted/60 focus:border-accent focus:outline-none sm:w-72"
          />
          <button
            type="button"
            aria-pressed={hotOnly}
            onClick={() => setHotOnly((v) => !v)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              hotOnly ? "border-highlight bg-highlight text-bg" : "border-line text-muted hover:border-fg hover:text-fg",
            )}
          >
            Hot only
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mx-4 mt-4 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm sm:mx-6">
          {error}
        </p>
      )}

      {/* Columns */}
      <div className="flex min-h-0 flex-1 snap-x snap-mandatory gap-4 overflow-x-auto px-4 py-5 sm:px-6">
        {LEAD_STATUSES.map((status) => {
          const list = columns[status];
          const isTarget = drop?.status === status;
          return (
            <section
              key={status}
              aria-label={STATUS_LABELS[status]}
              onDragOver={(e) => {
                // Cards stop propagation, so this only fires over empty column space: drop at the end.
                e.preventDefault();
                if (!isTarget || drop?.beforeId !== null) setDrop({ status, beforeId: null });
              }}
              onDrop={onDrop(status)}
              className={cn(
                "flex w-[82vw] shrink-0 snap-start flex-col rounded-2xl border bg-bg transition-colors sm:w-72 lg:w-auto lg:min-w-64 lg:flex-1",
                isTarget && dragId ? "border-accent/60 bg-accent/5" : "border-line",
              )}
            >
              <header className="flex items-center justify-between px-4 pb-2 pt-4">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <span
                    aria-hidden
                    className={cn(
                      "size-2 rounded-full",
                      status === "won" ? "bg-emerald-400" : status === "lost" ? "bg-muted/50" : status === "new" ? "bg-accent" : "bg-highlight",
                    )}
                  />
                  {STATUS_LABELS[status]}
                </h2>
                <span className="text-xs tabular-nums text-muted">{list.length}</span>
              </header>
              <ul className="flex min-h-24 flex-1 flex-col gap-3 px-3 pb-3 pt-1">
                {list.map((lead) => (
                  <LeadCard
                    key={lead.id}
                    lead={lead}
                    today={today}
                    dragging={dragId === lead.id}
                    dropBefore={isTarget && drop?.beforeId === lead.id && dragId !== lead.id}
                    onOpen={() => setOpenId(lead.id)}
                    onDragStart={onDragStart(lead.id)}
                    onDragEnd={endDrag}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const rect = e.currentTarget.getBoundingClientRect();
                      const after = e.clientY > rect.top + rect.height / 2;
                      const i = list.findIndex((l) => l.id === lead.id);
                      const beforeId = after ? (list[i + 1]?.id ?? null) : lead.id;
                      if (drop?.status !== status || drop.beforeId !== beforeId) setDrop({ status, beforeId });
                    }}
                  />
                ))}
                {isTarget && dragId && drop?.beforeId === null && (
                  <li aria-hidden className="h-0.5 rounded bg-accent" />
                )}
                {list.length === 0 && !dragId && (
                  <li className="grid flex-1 place-items-center rounded-xl border border-dashed border-line py-8 text-xs text-muted">
                    No leads
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>

      {openLead && (
        <LeadDrawer
          key={openLead.id}
          lead={openLead}
          today={today}
          onClose={() => setOpenId(null)}
          onMove={(status) => move(openLead.id, status, null)}
          onPatch={(patch) => patchLead(openLead.id, patch)}
        />
      )}
    </div>
  );
}
