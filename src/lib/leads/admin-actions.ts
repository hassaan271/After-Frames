"use server";

import { z } from "zod";
import { getAdmin } from "@/lib/auth";
import { LEAD_STATUSES } from "./types";

type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };

const SESSION_EXPIRED = { ok: false, error: "Your session has expired. Refresh the page and sign in again." } as const;

/** Every action re-checks the admin session (actions are public POST endpoints). */
async function admin() {
  return getAdmin();
}

const id = z.uuid();

/** Move a card: new status and/or position within the column. */
export async function moveLead(input: { id: string; status: string; position: number }): Promise<Result> {
  const parsed = z
    .object({ id, status: z.enum(LEAD_STATUSES), position: z.number().finite() })
    .safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid move" };
  const a = await admin();
  if (!a) return SESSION_EXPIRED;
  const { supabase } = a;

  const { data: current } = await supabase
    .from("leads")
    .select("status, last_contacted_at")
    .eq("id", parsed.data.id)
    .single();

  const patch: Record<string, unknown> = { status: parsed.data.status, position: parsed.data.position };
  // First time a lead leaves "New", treat that as first contact.
  if (current && current.status === "new" && parsed.data.status !== "new" && !current.last_contacted_at) {
    patch.last_contacted_at = new Date().toISOString();
  }
  if (parsed.data.status !== "lost") patch.lost_reason = null;

  const { error } = await supabase.from("leads").update(patch).eq("id", parsed.data.id);
  return error ? { ok: false, error: error.message } : { ok: true, data: null };
}

/** Update the follow-up date (YYYY-MM-DD or null) or the lost reason. */
export async function updateLeadDetails(input: {
  id: string;
  follow_up_at?: string | null;
  lost_reason?: string | null;
}): Promise<Result> {
  const parsed = z
    .object({
      id,
      follow_up_at: z.iso.date().nullable().optional(),
      lost_reason: z.string().trim().max(500).nullable().optional(),
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid details" };
  const a = await admin();
  if (!a) return SESSION_EXPIRED;
  const { supabase } = a;
  const { id: leadId, ...patch } = parsed.data;
  const { error } = await supabase.from("leads").update(patch).eq("id", leadId);
  return error ? { ok: false, error: error.message } : { ok: true, data: null };
}

/** Mark that the lead was contacted just now (resets the Phase 4 follow-up timer). */
export async function markContacted(leadId: string): Promise<Result<string>> {
  if (!id.safeParse(leadId).success) return { ok: false, error: "Invalid lead" };
  const a = await admin();
  if (!a) return SESSION_EXPIRED;
  const { supabase } = a;
  const now = new Date().toISOString();
  const { error } = await supabase.from("leads").update({ last_contacted_at: now }).eq("id", leadId);
  return error ? { ok: false, error: error.message } : { ok: true, data: now };
}

