"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { createClient } from "@/lib/clients/actions";
import type { ClientRow } from "@/lib/clients/queries";
import { CLIENT_STATUSES, CLIENT_STATUS_LABELS, type ClientStatus } from "@/lib/clients/types";
import { formatDate } from "@/lib/leads/labels";
import { AdminHeader, FieldLabel, Pill, fieldClass } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

const statusTone = { active: "green", on_hold: "amber", past: "muted" } as const;

export function ClientsList({ clients }: { clients: ClientRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<ClientStatus | "all">("all");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter(
      (c) =>
        (status === "all" || c.status === status) &&
        (!q || [c.name, c.company ?? "", c.email ?? "", c.whatsapp ?? ""].some((v) => v.toLowerCase().includes(q))),
    );
  }, [clients, query, status]);

  const add = (form: FormData) =>
    startTransition(async () => {
      const res = await createClient({
        name: String(form.get("name") ?? ""),
        company: String(form.get("company") ?? ""),
        email: String(form.get("email") ?? ""),
        whatsapp: String(form.get("whatsapp") ?? ""),
      });
      if (res.ok) router.push(`/admin/clients/${res.data}`);
      else setError(res.error);
    });

  const counts = Object.fromEntries(CLIENT_STATUSES.map((s) => [s, clients.filter((c) => c.status === s).length]));

  return (
    <div className="flex flex-1 flex-col">
      <AdminHeader
        title="Clients"
        subtitle={`${counts.active} active · ${counts.on_hold} on hold · ${counts.past} past`}
        actions={
          <>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search clients…"
              aria-label="Search clients"
              className="w-full rounded-full border border-line bg-surface px-4 py-2 text-sm placeholder:text-muted/60 focus:border-accent focus:outline-none sm:w-64" />
            <button type="button" onClick={() => setAdding((v) => !v)}
              className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-fg hover:bg-accent-hover">
              {adding ? "Cancel" : "Add client"}
            </button>
          </>
        }
      />

      <div className="px-4 py-5 sm:px-6">
        {adding && (
          <form action={add} className="mb-6 grid gap-4 rounded-2xl border border-line bg-surface/50 p-5 sm:grid-cols-2 lg:grid-cols-5">
            <div><FieldLabel htmlFor="c-name">Name *</FieldLabel><input id="c-name" name="name" required className={fieldClass} /></div>
            <div><FieldLabel htmlFor="c-company">Company</FieldLabel><input id="c-company" name="company" className={fieldClass} /></div>
            <div><FieldLabel htmlFor="c-email">Email</FieldLabel><input id="c-email" name="email" type="email" className={fieldClass} /></div>
            <div><FieldLabel htmlFor="c-wa">WhatsApp</FieldLabel><input id="c-wa" name="whatsapp" type="tel" className={fieldClass} /></div>
            <div className="flex items-end">
              <button type="submit" disabled={pending} className="w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-fg hover:bg-accent-hover disabled:opacity-50">
                {pending ? "Saving…" : "Create client"}
              </button>
            </div>
            {error && <p role="alert" className="text-sm text-accent sm:col-span-2 lg:col-span-5">{error}</p>}
          </form>
        )}

        <div className="mb-4 flex flex-wrap gap-2">
          {(["all", ...CLIENT_STATUSES] as const).map((s) => (
            <button key={s} type="button" onClick={() => setStatus(s)} aria-pressed={status === s}
              className={cn("rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                status === s ? "border-fg bg-fg text-bg" : "border-line text-muted hover:text-fg")}>
              {s === "all" ? `All ${clients.length}` : `${CLIENT_STATUS_LABELS[s]} ${counts[s]}`}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line px-6 py-16 text-center text-muted">
            {clients.length === 0
              ? "No clients yet. Convert a Won lead from the Leads board, or add one manually."
              : "No clients match your filters."}
          </div>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
            {visible.map((c) => (
              <li key={c.id}>
                <Link href={`/admin/clients/${c.id}`}
                  className="grid gap-1 px-5 py-4 transition-colors hover:bg-surface sm:grid-cols-[1.5fr_1.2fr_auto_auto] sm:items-center sm:gap-6">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{c.name}</p>
                    {c.company && <p className="truncate text-sm text-muted">{c.company}</p>}
                  </div>
                  <p className="truncate text-sm text-muted">{c.email ?? c.whatsapp ?? "No contact details"}</p>
                  <p className="text-sm text-muted">
                    {c.open_projects} open / {c.project_count} project{c.project_count === 1 ? "" : "s"}
                    <span className="ml-3 hidden lg:inline">since {formatDate(c.created_at, true)}</span>
                  </p>
                  <Pill tone={statusTone[c.status]}>{CLIENT_STATUS_LABELS[c.status]}</Pill>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
