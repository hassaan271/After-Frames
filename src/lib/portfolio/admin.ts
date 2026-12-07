import "server-only";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { PORTFOLIO_COLUMNS, type PortfolioItem } from "./types";

/** Every item, published or not (admin only, never cached). */
export async function listAllPortfolio(): Promise<PortfolioItem[]> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("portfolio_items")
    .select(PORTFOLIO_COLUMNS)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load portfolio: ${error.message}`);
  return (data ?? []) as PortfolioItem[];
}

export async function getPortfolioForEdit(id: string): Promise<PortfolioItem> {
  const { supabase } = await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data, error } = await supabase.from("portfolio_items").select(PORTFOLIO_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load item: ${error.message}`);
  if (!data) notFound();
  return data as PortfolioItem;
}
