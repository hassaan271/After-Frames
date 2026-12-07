import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const fieldClass =
  "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none [color-scheme:dark]";

export function FieldLabel({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-muted">
      {children}
    </label>
  );
}

export function AdminHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 border-b border-line px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-muted">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

const tones = {
  green: "bg-emerald-400/15 text-emerald-300",
  amber: "bg-highlight/15 text-highlight",
  red: "bg-accent/15 text-accent",
  muted: "bg-surface-raised text-muted",
  fg: "bg-surface-raised text-fg",
} as const;

export function Pill({ tone = "muted", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>
      {children}
    </span>
  );
}

export function AdminSkeleton() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="border-b border-line px-4 py-5 sm:px-6">
        <div className="h-8 w-40 animate-pulse rounded bg-surface-raised" />
        <div className="mt-2 h-4 w-64 animate-pulse rounded bg-surface" />
      </div>
      <div className="grid gap-3 px-4 py-6 sm:px-6">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-xl bg-surface" />
        ))}
      </div>
    </div>
  );
}
