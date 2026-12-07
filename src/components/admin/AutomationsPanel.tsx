"use client";

import { useState, useTransition } from "react";
import { runFollowUpsNow, sendTestAlert, sendWeeklySummaryNow } from "@/lib/automations/admin-actions";
import type { Result } from "@/lib/admin/action-utils";
import { cn } from "@/lib/utils";

export type AutomationStatus = { label: string; on: boolean; detail: string }[];

export function AutomationsPanel({ status }: { status: AutomationStatus }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<Result<string>>) =>
    startTransition(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: r.data } : { ok: false, text: r.error });
    });

  return (
    <section className="rounded-2xl border border-line">
      <h2 className="border-b border-line px-5 py-4 font-display text-lg font-semibold">Automations</h2>
      <ul className="divide-y divide-line">
        {status.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
            <span className="flex items-center gap-2.5">
              <span className={cn("size-2 rounded-full", s.on ? "bg-emerald-400" : "bg-muted/40")} />
              {s.label}
            </span>
            <span className="text-right text-xs text-muted">{s.detail}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2 border-t border-line px-5 py-4">
        <button type="button" disabled={pending} onClick={() => run(sendTestAlert)}
          className="rounded-full border border-line px-3.5 py-2 text-sm hover:border-fg disabled:opacity-50">Send test alert</button>
        <button type="button" disabled={pending} onClick={() => run(runFollowUpsNow)}
          className="rounded-full border border-line px-3.5 py-2 text-sm hover:border-fg disabled:opacity-50">Run follow-ups now</button>
        <button type="button" disabled={pending} onClick={() => run(sendWeeklySummaryNow)}
          className="rounded-full border border-line px-3.5 py-2 text-sm hover:border-fg disabled:opacity-50">Send weekly summary now</button>
      </div>
      {msg && (
        <p role="status" className={cn("mx-5 mb-4 rounded-xl border px-4 py-3 text-sm",
          msg.ok ? "border-emerald-400/30 bg-emerald-400/5" : "border-accent/40 bg-accent/10")}>
          {pending ? "Working…" : msg.text}
        </p>
      )}
    </section>
  );
}
