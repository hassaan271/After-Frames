"use server";

import { z } from "zod";
import { fail, logActivity, ok, withAdmin, type Result } from "./action-utils";
import type { LeadNote } from "@/lib/leads/types";

export type NoteParent = { type: "lead" | "client"; id: string };

const parentSchema = z.object({ type: z.enum(["lead", "client"]), id: z.uuid() });
const column = (p: NoteParent) => (p.type === "lead" ? "lead_id" : "client_id");

export async function listNotes(parent: NoteParent): Promise<Result<LeadNote[]>> {
  const p = parentSchema.safeParse(parent);
  if (!p.success) return fail("Invalid record");
  return withAdmin(async ({ supabase }) => {
    const { data, error } = await supabase
      .from("notes")
      .select("id, created_at, body, author_id")
      .eq(column(p.data), p.data.id)
      .order("created_at", { ascending: false });
    return error ? fail(error.message) : ok((data ?? []) as LeadNote[]);
  });
}

export async function addNote(parent: NoteParent, body: string): Promise<Result<LeadNote>> {
  const parsed = z.object({ parent: parentSchema, body: z.string().trim().min(1).max(10000) }).safeParse({ parent, body });
  if (!parsed.success) return fail("Write a note first");
  return withAdmin(async (admin) => {
    const { parent: p, body: text } = parsed.data;
    const { data, error } = await admin.supabase
      .from("notes")
      .insert({ [column(p)]: p.id, body: text, author_id: admin.user.id })
      .select("id, created_at, body, author_id")
      .single();
    if (error) return fail(error.message);
    if (p.type === "client") await logActivity(admin, "client", p.id, "note_added", { note_id: data.id });
    return ok(data as LeadNote);
  });
}

export async function deleteNote(noteId: string): Promise<Result> {
  if (!z.uuid().safeParse(noteId).success) return fail("Invalid note");
  return withAdmin(async ({ supabase }) => {
    const { error } = await supabase.from("notes").delete().eq("id", noteId);
    return error ? fail(error.message) : ok(null);
  });
}
