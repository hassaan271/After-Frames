import "server-only";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { CLIENT_COLUMNS, PROJECT_COLUMNS, type Client, type Project } from "./types";

export type ClientRow = Client & { project_count: number; open_projects: number };

export async function getClients(): Promise<ClientRow[]> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("clients")
    .select(`${CLIENT_COLUMNS}, projects(status)`)
    .order("created_at", { ascending: false })
    .limit(2000);
  if (error) throw new Error(`Could not load clients: ${error.message}`);
  type Row = Client & { projects: { status: string }[] | null };
  return ((data ?? []) as unknown as Row[]).map(({ projects, ...c }) => ({
    ...c,
    project_count: projects?.length ?? 0,
    open_projects: projects?.filter((p) => !["delivered", "cancelled"].includes(p.status)).length ?? 0,
  }));
}

export async function getClientDetail(id: string) {
  const { supabase } = await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [{ data: client, error }, { data: projects }] = await Promise.all([
    supabase.from("clients").select(CLIENT_COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("projects").select(PROJECT_COLUMNS).eq("client_id", id).order("created_at", { ascending: false }),
  ]);
  if (error) throw new Error(`Could not load client: ${error.message}`);
  if (!client) notFound();

  let lead: { id: string; created_at: string; service: string; score: number; description: string } | null = null;
  if (client.lead_id) {
    const { data } = await supabase
      .from("leads")
      .select("id, created_at, service, score, description")
      .eq("id", client.lead_id)
      .maybeSingle();
    lead = data;
  }

  return { client: client as Client, projects: (projects ?? []) as Project[], lead };
}
