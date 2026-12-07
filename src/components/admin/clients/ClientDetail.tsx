"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { siteConfig } from "@config";
import { deleteClient, deleteProject, saveProject, updateClient, type ProjectInput } from "@/lib/clients/actions";
import {
  CLIENT_STATUSES,
  CLIENT_STATUS_LABELS,
  CURRENCIES,
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  formatMoney,
  type Client,
  type Currency,
  type Project,
  type ProjectStatus,
} from "@/lib/clients/types";
import { formatDate, formatDay, serviceLabel } from "@/lib/leads/labels";
import { AdminHeader, FieldLabel, Pill, fieldClass } from "@/components/admin/ui";
import { NotesPanel } from "@/components/admin/NotesPanel";
import { ScoreBadge } from "@/components/admin/ScoreBadge";

const projectTone: Record<ProjectStatus, "muted" | "amber" | "fg" | "green" | "red"> = {
  planning: "muted",
  in_progress: "amber",
  review: "fg",
  delivered: "green",
  cancelled: "red",
};

type Lead = { id: string; created_at: string; service: string; score: number; description: string } | null;

export function ClientDetail({ client: initial, projects: initialProjects, lead }: {
  client: Client;
  projects: Project[];
  lead: Lead;
}) {
  const router = useRouter();
  const [client, setClient] = useState(initial);
  const [projects, setProjects] = useState(initialProjects);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const saveDetails = (form: FormData) => {
    const values = {
      name: String(form.get("name") ?? ""),
      company: String(form.get("company") ?? ""),
      email: String(form.get("email") ?? ""),
      whatsapp: String(form.get("whatsapp") ?? ""),
      country: String(form.get("country") ?? ""),
      website: String(form.get("website") ?? ""),
    };
    startTransition(async () => {
      const res = await updateClient(client.id, values);
      if (res.ok) {
        setClient((c) => ({
          ...c,
          ...Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim() || null])),
          name: values.name.trim(),
        }));
        setMessage({ tone: "ok", text: "Saved." });
      } else setMessage({ tone: "error", text: res.error });
    });
  };

  const setStatus = (status: Client["status"]) => {
    const before = client.status;
    setClient((c) => ({ ...c, status }));
    startTransition(async () => {
      const res = await updateClient(client.id, { status });
      if (!res.ok) {
        setClient((c) => ({ ...c, status: before }));
        setMessage({ tone: "error", text: res.error });
      }
    });
  };

  const remove = () => {
    if (!window.confirm(`Delete ${client.name} and all their projects and notes? This can't be undone.`)) return;
    startTransition(async () => {
      const res = await deleteClient(client.id);
      if (res.ok) router.push("/admin/clients");
      else setMessage({ tone: "error", text: res.error });
    });
  };

  const totals = projects
    .filter((p) => p.status !== "cancelled" && p.amount != null && p.currency)
    .reduce<Record<string, number>>((acc, p) => ({ ...acc, [p.currency!]: (acc[p.currency!] ?? 0) + Number(p.amount) }), {});

  return (
    <div className="flex flex-1 flex-col">
      <AdminHeader
        title={client.name}
        subtitle={
          <span>
            <Link href="/admin/clients" className="hover:text-fg">← Clients</Link>
            {client.company ? ` · ${client.company}` : ""} · client since {formatDate(client.created_at, true)}
          </span>
        }
        actions={
          <>
            <select value={client.status} onChange={(e) => setStatus(e.target.value as Client["status"])}
              aria-label="Client status" className={`${fieldClass} w-auto rounded-full`}>
              {CLIENT_STATUSES.map((s) => <option key={s} value={s}>{CLIENT_STATUS_LABELS[s]}</option>)}
            </select>
            {client.email && <a href={`mailto:${client.email}`} className="rounded-full border border-line px-4 py-2 text-sm hover:border-fg">Email</a>}
            {client.whatsapp && (
              <a href={`https://wa.me/${client.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer"
                className="rounded-full border border-line px-4 py-2 text-sm hover:border-fg">WhatsApp</a>
            )}
          </>
        }
      />

      {message && (
        <p role={message.tone === "error" ? "alert" : "status"}
          className={`mx-4 mt-4 rounded-xl border px-4 py-3 text-sm sm:mx-6 ${message.tone === "error" ? "border-accent/40 bg-accent/10" : "border-emerald-400/30 bg-emerald-400/5"}`}>
          {message.text}
        </p>
      )}

      <div className="grid gap-8 px-4 py-6 sm:px-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-8">
          {/* Projects */}
          <section>
            <div className="mb-3 flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-semibold">
                Projects{" "}
                <span className="text-sm font-normal text-muted">
                  {Object.entries(totals).map(([cur, sum]) => formatMoney(sum, cur as Currency)).join(" + ")}
                </span>
              </h2>
              {editing !== "new" && (
                <button type="button" onClick={() => setEditing("new")}
                  className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-fg hover:bg-accent-hover">
                  Add project
                </button>
              )}
            </div>
            <ul className="space-y-3">
              {editing === "new" && (
                <li>
                  <ProjectForm
                    onCancel={() => setEditing(null)}
                    onSave={async (values) => {
                      const res = await saveProject(client.id, null, values);
                      if (res.ok) {
                        setProjects((p) => [res.data, ...p]);
                        setEditing(null);
                      }
                      return res.ok ? null : res.error;
                    }}
                  />
                </li>
              )}
              {projects.length === 0 && editing !== "new" && (
                <li className="rounded-2xl border border-dashed border-line px-5 py-10 text-center text-sm text-muted">No projects yet.</li>
              )}
              {projects.map((p) =>
                editing === p.id ? (
                  <li key={p.id}>
                    <ProjectForm
                      project={p}
                      onCancel={() => setEditing(null)}
                      onDelete={async () => {
                        const res = await deleteProject(p.id);
                        if (res.ok) {
                          setProjects((all) => all.filter((x) => x.id !== p.id));
                          setEditing(null);
                        }
                        return res.ok ? null : res.error;
                      }}
                      onSave={async (values) => {
                        const res = await saveProject(client.id, p.id, values);
                        if (res.ok) {
                          setProjects((all) => all.map((x) => (x.id === p.id ? res.data : x)));
                          setEditing(null);
                        }
                        return res.ok ? null : res.error;
                      }}
                    />
                  </li>
                ) : (
                  <li key={p.id}>
                    <button type="button" onClick={() => setEditing(p.id)}
                      className="grid w-full gap-2 rounded-2xl border border-line bg-surface p-4 text-left transition-colors hover:border-muted/60 sm:grid-cols-[1fr_auto] sm:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold">{p.title}</p>
                          <Pill tone={projectTone[p.status]}>{PROJECT_STATUS_LABELS[p.status]}</Pill>
                        </div>
                        <p className="mt-1 text-sm text-muted">
                          {[
                            p.service && serviceLabel(p.service),
                            p.start_date && `Start ${formatDay(p.start_date)}`,
                            p.due_date && `Due ${formatDay(p.due_date)}`,
                            p.delivered_at && `Delivered ${formatDate(p.delivered_at)}`,
                          ].filter(Boolean).join(" · ") || "No dates set"}
                        </p>
                      </div>
                      <span className="font-display text-lg font-semibold tabular-nums">{formatMoney(p.amount, p.currency) ?? ""}</span>
                    </button>
                  </li>
                ),
              )}
            </ul>
          </section>

          {/* Contact details */}
          <section>
            <h2 className="mb-3 font-display text-xl font-semibold">Contact details</h2>
            <form action={saveDetails} className="grid gap-4 rounded-2xl border border-line bg-surface/50 p-5 sm:grid-cols-2">
              <div><FieldLabel htmlFor="name">Name</FieldLabel><input id="name" name="name" required defaultValue={client.name} className={fieldClass} /></div>
              <div><FieldLabel htmlFor="company">Company</FieldLabel><input id="company" name="company" defaultValue={client.company ?? ""} className={fieldClass} /></div>
              <div><FieldLabel htmlFor="email">Email</FieldLabel><input id="email" name="email" type="email" defaultValue={client.email ?? ""} className={fieldClass} /></div>
              <div><FieldLabel htmlFor="whatsapp">WhatsApp</FieldLabel><input id="whatsapp" name="whatsapp" type="tel" defaultValue={client.whatsapp ?? ""} className={fieldClass} /></div>
              <div><FieldLabel htmlFor="country">Country code</FieldLabel><input id="country" name="country" maxLength={2} placeholder="IN" defaultValue={client.country ?? ""} className={`${fieldClass} uppercase`} /></div>
              <div><FieldLabel htmlFor="website">Website</FieldLabel><input id="website" name="website" type="url" placeholder="https://" defaultValue={client.website ?? ""} className={fieldClass} /></div>
              <div className="flex items-center justify-between gap-3 sm:col-span-2">
                <button type="button" onClick={remove} className="text-sm text-muted hover:text-accent">Delete client</button>
                <button type="submit" disabled={pending} className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg hover:bg-accent-hover disabled:opacity-50">
                  {pending ? "Saving…" : "Save details"}
                </button>
              </div>
            </form>
          </section>
        </div>

        <div className="space-y-8">
          {lead && (
            <section className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">Original enquiry</span>
                <ScoreBadge score={lead.score} />
              </div>
              <p className="mt-2 text-sm text-muted">{serviceLabel(lead.service)} · {formatDate(lead.created_at, true)}</p>
              <p className="mt-3 line-clamp-5 whitespace-pre-wrap text-sm leading-relaxed">{lead.description}</p>
            </section>
          )}
          <NotesPanel parent={{ type: "client", id: client.id }} title="Client notes" />
          {lead && <NotesPanel parent={{ type: "lead", id: lead.id }} title="Notes from the lead stage" />}
        </div>
      </div>
    </div>
  );
}

function ProjectForm({ project, onSave, onCancel, onDelete }: {
  project?: Project;
  onSave: (v: ProjectInput) => Promise<string | null>;
  onCancel: () => void;
  onDelete?: () => Promise<string | null>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (form: FormData) => {
    const amountRaw = String(form.get("amount") ?? "").replace(/,/g, "").trim();
    const values: ProjectInput = {
      title: String(form.get("title") ?? ""),
      service: String(form.get("service") ?? ""),
      status: String(form.get("status")) as ProjectStatus,
      amount: amountRaw ? Number(amountRaw) : null,
      currency: (String(form.get("currency") || "") || null) as Currency | null,
      start_date: String(form.get("start_date") || "") || null,
      due_date: String(form.get("due_date") || "") || null,
    };
    if (values.amount != null && Number.isNaN(values.amount)) return setError("Amount must be a number");
    startTransition(async () => setError(await onSave(values)));
  };

  return (
    <form action={submit} className="grid gap-4 rounded-2xl border border-accent/40 bg-surface p-5 sm:grid-cols-2 lg:grid-cols-4">
      <div className="sm:col-span-2"><FieldLabel htmlFor="p-title">Title</FieldLabel>
        <input id="p-title" name="title" required defaultValue={project?.title} placeholder="Brand film, website redesign…" className={fieldClass} /></div>
      <div><FieldLabel htmlFor="p-service">Service</FieldLabel>
        <select id="p-service" name="service" defaultValue={project?.service ?? ""} className={fieldClass}>
          <option value="">—</option>
          {siteConfig.enquiryServices.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select></div>
      <div><FieldLabel htmlFor="p-status">Status</FieldLabel>
        <select id="p-status" name="status" defaultValue={project?.status ?? "planning"} className={fieldClass}>
          {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{PROJECT_STATUS_LABELS[s]}</option>)}
        </select></div>
      <div><FieldLabel htmlFor="p-amount">Amount</FieldLabel>
        <input id="p-amount" name="amount" inputMode="decimal" defaultValue={project?.amount ?? ""} placeholder="75000" className={fieldClass} /></div>
      <div><FieldLabel htmlFor="p-currency">Currency</FieldLabel>
        <select id="p-currency" name="currency" defaultValue={project?.currency ?? "INR"} className={fieldClass}>
          {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select></div>
      <div><FieldLabel htmlFor="p-start">Start</FieldLabel>
        <input id="p-start" name="start_date" type="date" defaultValue={project?.start_date ?? ""} className={fieldClass} /></div>
      <div><FieldLabel htmlFor="p-due">Due</FieldLabel>
        <input id="p-due" name="due_date" type="date" defaultValue={project?.due_date ?? ""} className={fieldClass} /></div>
      {error && <p role="alert" className="text-sm text-accent sm:col-span-2 lg:col-span-4">{error}</p>}
      <div className="flex items-center justify-between gap-3 sm:col-span-2 lg:col-span-4">
        {onDelete ? (
          <button type="button" disabled={pending}
            onClick={() => window.confirm("Delete this project? This can't be undone.") && startTransition(async () => setError(await onDelete()))}
            className="text-sm text-muted hover:text-accent">Delete project</button>
        ) : <span />}
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="rounded-full border border-line px-4 py-2 text-sm hover:border-fg">Cancel</button>
          <button type="submit" disabled={pending} className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-fg hover:bg-accent-hover disabled:opacity-50">
            {pending ? "Saving…" : project ? "Save project" : "Add project"}
          </button>
        </div>
      </div>
    </form>
  );
}
