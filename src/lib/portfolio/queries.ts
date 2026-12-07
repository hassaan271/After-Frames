import { cacheLife, cacheTag } from "next/cache";
import { samplePortfolio } from "@/content/sample-portfolio";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { PORTFOLIO_COLUMNS, type PortfolioItem } from "./types";

/** Cache tag — Phase 3's portfolio manager calls revalidateTag(PORTFOLIO_TAG). */
export const PORTFOLIO_TAG = "portfolio";

function normalize(row: PortfolioItem): PortfolioItem {
  return {
    ...row,
    tags: row.tags ?? [],
    gallery: row.gallery ?? [],
    metrics: Array.isArray(row.metrics) ? row.metrics : [],
  };
}

/** All published items, ordered. Falls back to sample data until Supabase is set up. */
export async function getPublishedPortfolio(): Promise<PortfolioItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(PORTFOLIO_TAG);

  if (!isSupabaseConfigured) return samplePortfolio;

  const { data, error } = await createPublicClient()
    .from("portfolio_items")
    .select(PORTFOLIO_COLUMNS)
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[portfolio] failed to load:", error.message);
    return [];
  }
  return (data as PortfolioItem[]).map(normalize);
}

export async function getFeaturedPortfolio(limit = 4): Promise<PortfolioItem[]> {
  const items = await getPublishedPortfolio();
  const featured = items.filter((i) => i.is_featured);
  return (featured.length ? featured : items).slice(0, limit);
}

export async function getPortfolioItem(slug: string): Promise<PortfolioItem | null> {
  const items = await getPublishedPortfolio();
  return items.find((i) => i.slug === slug) ?? null;
}

