import "server-only";
import { requireAdmin } from "@/lib/auth";
import { LEAD_COLUMNS, type Lead } from "./types";

/** All leads for the board. Admin-only (checked here and by RLS). Never cached. */
export async function getBoardLeads(): Promise<Lead[]> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("leads")
    .select(`${LEAD_COLUMNS}, clients(id)`)
    .order("position", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw new Error(`Could not load leads: ${error.message}`);
  type Row = Omit<Lead, "client_id"> & { clients: { id: string } | { id: string }[] | null };
  return ((data ?? []) as unknown as Row[]).map(({ clients, ...lead }) => ({
    ...lead,
    client_id: (Array.isArray(clients) ? clients[0]?.id : clients?.id) ?? null,
  }));
}
