"use client";

import { useEffect, useState, useTransition } from "react";
import { addNote, deleteNote, listNotes, type NoteParent } from "@/lib/admin/notes-actions";
import type { LeadNote } from "@/lib/leads/types";
import { formatDateTime } from "@/lib/leads/labels";
import { cn } from "@/lib/utils";

const field =
  "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none";

/** Notes for a lead or a client: list, add (Ctrl+Enter), delete. */
export function NotesPanel({ parent, title = "Notes" }: { parent: NoteParent; title?: string }) {
  const [notes, setNotes] = useState<LeadNote[] | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let alive = true;
    listNotes(parent).then((res) => {
      if (!alive) return;
      if (res.ok) setNotes(res.data);
      else setError(res.error);
    });
    return () => {
      alive = false;
    };
  }, [parent.type, parent.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = () => {
    const body = draft.trim();
    if (!body) return;
    startTransition(async () => {
      const res = await addNote(parent, body);
      if (res.ok) {
        setNotes((n) => [res.data, ...(n ?? [])]);
        setDraft("");
        setError(null);
      } else setError(res.error);
    });
  };

  const remove = (id: string) => {
    if (!window.confirm("Delete this note? This can't be undone.")) return;
    const before = notes;
    setNotes((n) => n?.filter((x) => x.id !== id) ?? null);
    startTransition(async () => {
      const res = await deleteNote(id);
      if (!res.ok) {
        setNotes(before);
        setError(res.error);
      }
    });
  };

  return (
    <section>
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-muted">{title}</span>
      {error && <p role="alert" className="mb-3 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">{error}</p>}
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
        }}
        rows={3}
        placeholder="Call summary, quote sent, next steps… (Ctrl+Enter to save)"
        className={cn(field, "resize-y")}
      />
      <div className="mt-2 flex justify-end">
        <button type="button" onClick={submit} disabled={pending || !draft.trim()}
          className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-fg hover:bg-accent-hover disabled:opacity-40">
          Add note
        </button>
      </div>
      <ul className="mt-4 space-y-3">
        {notes === null && !error && <li className="h-16 animate-pulse rounded-xl bg-surface" />}
        {notes?.length === 0 && <li className="text-sm text-muted">No notes yet.</li>}
        {notes?.map((n) => (
          <li key={n.id} className="group rounded-xl border border-line bg-surface p-4">
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{n.body}</p>
            <div className="mt-2 flex items-center justify-between text-xs text-muted">
              <span>{formatDateTime(n.created_at)}</span>
              <button type="button" onClick={() => remove(n.id)}
                className="opacity-0 transition-opacity hover:text-accent focus:opacity-100 group-hover:opacity-100">
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
