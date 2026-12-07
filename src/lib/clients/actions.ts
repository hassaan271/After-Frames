"use server";

import { z } from "zod";
import { fail, logActivity, ok, withAdmin, type Result } from "@/lib/admin/action-utils";
import { serviceLabel } from "@/lib/leads/labels";
import { CLIENT_STATUSES, CURRENCIES, PROJECT_COLUMNS, PROJECT_STATUSES, type Project } from "./types";

const id = z.uuid();
const optText = (max = 200) =>
  z.string().trim().max(max).transform((v) => v || null).nullable().optional();

/** Won lead → client (+ a first project). Idempotent: returns the existing client if already converted. */
export async function convertLeadToClient(leadId: string): Promise<Result<string>> {
  if (!id.safeParse(leadId).success) return fail("Invalid lead");
  return withAdmin(async (admin) => {
    const { supabase } = admin;
    const { data: existing } = await supabase.from("clients").select("id").eq("lead_id", leadId).maybeSingle();
    if (existing) return ok(existing.id);

    const { data: lead, error: leadErr } = await supabase
      .from("leads")
      .select("id, name, email, whatsapp, country, service, status")
      .eq("id", leadId)
      .single();
    if (leadErr || !lead) return fail("Lead not found");
    if (lead.status !== "won") return fail("Move the lead to Won before converting it.");

    const { data: client, error } = await supabase
      .from("clients")
      .insert({
        name: lead.name,
        email: lead.email,
        whatsapp: lead.whatsapp,
        country: lead.country,
        lead_id: lead.id,
        status: "active",
      })
      .select("id")
      .single();
    if (error) {
      // Unique lead_id: someone converted it at the same moment.
      const { data: again } = await supabase.from("clients").select("id").eq("lead_id", leadId).maybeSingle();
      return again ? ok(again.id) : fail(error.message);
    }

    await supabase.from("projects").insert({
      client_id: client.id,
      title: serviceLabel(lead.service),
      service: lead.service,
      status: "planning",
    });
    await logActivity(admin, "client", client.id, "converted", { name: lead.name, lead_id: lead.id });
    return ok(client.id);
  });
}

const clientSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  company: optText(),
  email: z.union([z.email().trim(), z.literal("")]).transform((v) => v || null).nullable().optional(),
  whatsapp: optText(25),
  country: z.string().trim().toUpperCase().max(2).transform((v) => v || null).nullable().optional(),
  website: optText(300),
  status: z.enum(CLIENT_STATUSES).optional(),
});
export type ClientInput = z.input<typeof clientSchema>;

export async function createClient(input: ClientInput): Promise<Result<string>> {
  const parsed = clientSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the details");
  return withAdmin(async (admin) => {
    const { data, error } = await admin.supabase.from("clients").insert(parsed.data).select("id").single();
    if (error) return fail(error.message);
    await logActivity(admin, "client", data.id, "created", { name: parsed.data.name });
    return ok(data.id);
  });
}

export async function updateClient(clientId: string, input: Partial<ClientInput>): Promise<Result> {
  const parsed = clientSchema.partial().safeParse(input);
  if (!id.safeParse(clientId).success || !parsed.success) {
    return fail(parsed.success ? "Invalid client" : (parsed.error.issues[0]?.message ?? "Check the details"));
  }
  return withAdmin(async ({ supabase }) => {
    const { error } = await supabase.from("clients").update(parsed.data).eq("id", clientId);
    return error ? fail(error.message) : ok(null);
  });
}

export async function deleteClient(clientId: string): Promise<Result> {
  if (!id.safeParse(clientId).success) return fail("Invalid client");
  return withAdmin(async ({ supabase }) => {
    const { error } = await supabase.from("clients").delete().eq("id", clientId);
    return error ? fail(error.message) : ok(null);
  });
}

const projectSchema = z.object({
  title: z.string().trim().min(1, "Project title is required").max(200),
  service: optText(40),
  status: z.enum(PROJECT_STATUSES),
  amount: z.number().nonnegative().max(1e10).nullable().optional(),
  currency: z.enum(CURRENCIES).nullable().optional(),
  start_date: z.iso.date().nullable().optional(),
  due_date: z.iso.date().nullable().optional(),
});
export type ProjectInput = z.input<typeof projectSchema>;

export async function saveProject(
  clientId: string,
  projectId: string | null,
  input: ProjectInput,
): Promise<Result<Project>> {
  const parsed = projectSchema.safeParse(input);
  if (!id.safeParse(clientId).success) return fail("Invalid client");
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the project");
  return withAdmin(async (admin) => {
    const { supabase } = admin;
    const values = {
      ...parsed.data,
      currency: parsed.data.amount != null ? (parsed.data.currency ?? "INR") : parsed.data.currency,
    };
    let delivered_at: string | null | undefined;
    if (values.status === "delivered") {
      const { data: prev } = projectId
        ? await supabase.from("projects").select("delivered_at").eq("id", projectId).maybeSingle()
        : { data: null };
      delivered_at = prev?.delivered_at ?? new Date().toISOString();
    } else delivered_at = null;

    const query = projectId
      ? supabase.from("projects").update({ ...values, delivered_at }).eq("id", projectId).eq("client_id", clientId)
      : supabase.from("projects").insert({ ...values, delivered_at, client_id: clientId });
    const { data, error } = await query.select(PROJECT_COLUMNS).single();
    if (error) return fail(error.message);
    if (!projectId) await logActivity(admin, "project", data.id, "created", { title: values.title, client_id: clientId });
    return ok(data as Project);
  });
}

export async function deleteProject(projectId: string): Promise<Result> {
  if (!id.safeParse(projectId).success) return fail("Invalid project");
  return withAdmin(async ({ supabase }) => {
    const { error } = await supabase.from("projects").delete().eq("id", projectId);
    return error ? fail(error.message) : ok(null);
  });
}
