"use client";

import type { DragEvent } from "react";
import type { Lead } from "@/lib/leads/types";
import { budget, formatDate, formatDay, serviceLabel } from "@/lib/leads/labels";
import { ScoreBadge } from "./ScoreBadge";
import { cn } from "@/lib/utils";

export function LeadCard({
  lead,
  today,
  dragging,
  dropBefore,
  onOpen,
  onDragStart,
  onDragEnd,
  onDragOver,
}: {
  lead: Lead;
  today: string;
  dragging: boolean;
  dropBefore: boolean;
  onOpen: () => void;
  onDragStart: (e: DragEvent) => void;
  onDragEnd: () => void;
  onDragOver: (e: DragEvent) => void;
}) {
  const b = budget(lead.budget_range);
  const followUp = lead.follow_up_at;
  const overdue = followUp && followUp < today && lead.status !== "won" && lead.status !== "lost";
  const dueToday = followUp === today;

  return (
    <li onDragOver={onDragOver} className="relative">
      {dropBefore && <div aria-hidden className="absolute -top-1.5 left-0 right-0 h-0.5 rounded bg-accent" />}
      <button
        type="button"
        draggable
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onClick={onOpen}
        className={cn(
          "w-full cursor-grab rounded-xl border border-line bg-surface p-3.5 text-left transition-[border-color,opacity,transform] hover:border-muted/60 active:cursor-grabbing",
          dragging && "opacity-40",
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold leading-snug">{lead.name}</p>
          <ScoreBadge score={lead.score} />
        </div>
        <p className="mt-1 text-sm text-muted">{serviceLabel(lead.service)}</p>
        {b && (
          <p className="mt-2 text-xs text-muted">
            {b.inr} <span className="opacity-60">· {b.usd}</span>
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <span>{formatDate(lead.created_at)}</span>
          {lead.country && <span>{lead.country}</span>}
          {followUp && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5",
                overdue ? "bg-accent/15 text-accent" : dueToday ? "bg-highlight/15 text-highlight" : "bg-surface-raised",
              )}
            >
              <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                <rect x="2" y="3" width="12" height="11" rx="2" />
                <path d="M2 7h12M5.5 1.5v3M10.5 1.5v3" strokeLinecap="round" />
              </svg>
              {overdue ? "Overdue · " : dueToday ? "Today · " : ""}
              {formatDay(followUp)}
            </span>
          )}
        </div>
      </button>
    </li>
  );
}
