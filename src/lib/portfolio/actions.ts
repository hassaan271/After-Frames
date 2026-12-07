"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { siteConfig } from "@config";
import { fail, logActivity, ok, withAdmin, type Result } from "@/lib/admin/action-utils";
import { parseVideoUrl } from "@/lib/video";
import { PORTFOLIO_TAG } from "./queries";

const id = z.uuid();
const categoryKeys = siteConfig.portfolioCategories.map((c) => c.key) as [string, ...string[]];
const url = z.string().trim().max(1000).refine((v) => /^https?:\/\//.test(v) || v.startsWith("/"), "Must be a full URL");
const optional = (s: z.ZodType<string>) => z.union([s, z.literal("")]).transform((v) => v || null).nullable();

const itemSchema = z.object({
  id,
  title: z.string().trim().min(1, "Title is required").max(160),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug can only use lowercase letters, numbers and hyphens")
    .max(120),
  client_name: optional(z.string().trim().max(160)),
  category: z.enum(categoryKeys, { error: "Choose a category" }),
  tags: z.array(z.string().trim().min(1).max(40)).max(12),
  summary: z.string().trim().max(400),
  goal: z.string().trim().max(3000),
  result: z.string().trim().max(3000),
  metrics: z.array(z.object({ label: z.string().trim().min(1).max(60), value: z.string().trim().min(1).max(40) })).max(6),
  video_url: optional(
    z.string().trim().refine((v) => parseVideoUrl(v) !== null, "Use a YouTube or Vimeo link"),
  ),
  thumbnail_url: optional(url),
  gallery: z.array(url).max(24),
  live_url: optional(url),
  year: z.number().int().min(1990).max(2100).nullable(),
  is_featured: z.boolean(),
  is_published: z.boolean(),
  sort_order: z.number().int().min(-100000).max(100000),
});
const FIELD_LABELS: Record<string, string> = {
  title: "Title", slug: "URL", client_name: "Client name", category: "Category", tags: "Tags",
  summary: "Summary", goal: "Goal", result: "Result", metrics: "Metrics", video_url: "Video link",
  thumbnail_url: "Thumbnail", gallery: "Gallery", live_url: "Live website link", year: "Year",
};

export type PortfolioInput = z.input<typeof itemSchema>;

/** Create or update an item (the id is generated in the browser so uploads can use it as a folder). */
export async function savePortfolioItem(input: PortfolioInput, isNew: boolean): Promise<Result<string>> {
  const parsed = itemSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = FIELD_LABELS[String(issue?.path[0])] ?? "Item";
    return fail(issue ? `${field}: ${issue.message}` : "Check the form");
  }
  return withAdmin(async (admin) => {
    const { id: itemId, ...values } = parsed.data;
    const query = isNew
      ? admin.supabase.from("portfolio_items").insert({ id: itemId, ...values })
      : admin.supabase.from("portfolio_items").update(values).eq("id", itemId);
    const { error } = await query;
    if (error) {
      if (error.code === "23505") return fail("That URL slug is already used by another item.");
      return fail(error.message);
    }
    await logActivity(admin, "portfolio_item", itemId, isNew ? "created" : "updated", {
      title: values.title,
      published: values.is_published,
    });
    updateTag(PORTFOLIO_TAG);
    return ok(itemId);
  });
}

export async function setPortfolioFlags(
  itemId: string,
  flags: { is_published?: boolean; is_featured?: boolean },
): Promise<Result> {
  const parsed = z.object({ is_published: z.boolean().optional(), is_featured: z.boolean().optional() }).safeParse(flags);
  if (!id.safeParse(itemId).success || !parsed.success) return fail("Invalid change");
  return withAdmin(async (admin) => {
    const { data, error } = await admin.supabase
      .from("portfolio_items")
      .update(parsed.data)
      .eq("id", itemId)
      .select("title")
      .single();
    if (error) return fail(error.message);
    if (parsed.data.is_published !== undefined) {
      await logActivity(admin, "portfolio_item", itemId, parsed.data.is_published ? "published" : "unpublished", {
        title: data.title,
      });
    }
    updateTag(PORTFOLIO_TAG);
    return ok(null);
  });
}

/** Saves a new order: sort_order = index + 1. */
export async function reorderPortfolio(ids: string[]): Promise<Result> {
  const parsed = z.array(id).max(500).safeParse(ids);
  if (!parsed.success) return fail("Invalid order");
  return withAdmin(async ({ supabase }) => {
    const results = await Promise.all(
      parsed.data.map((itemId, i) => supabase.from("portfolio_items").update({ sort_order: i + 1 }).eq("id", itemId)),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) return fail(failed.error.message);
    updateTag(PORTFOLIO_TAG);
    return ok(null);
  });
}

/** Deletes the item and the images uploaded into its storage folder. */
export async function deletePortfolioItem(itemId: string): Promise<Result> {
  if (!id.safeParse(itemId).success) return fail("Invalid item");
  return withAdmin(async (admin) => {
    const { supabase } = admin;
    const { data: row } = await supabase.from("portfolio_items").select("title").eq("id", itemId).maybeSingle();
    const { error } = await supabase.from("portfolio_items").delete().eq("id", itemId);
    if (error) return fail(error.message);

    const folder = `items/${itemId}`;
    const { data: files } = await supabase.storage.from("portfolio").list(folder, { limit: 100 });
    if (files?.length) await supabase.storage.from("portfolio").remove(files.map((f) => `${folder}/${f.name}`));

    await logActivity(admin, "portfolio_item", itemId, "deleted", { title: row?.title ?? "" });
    updateTag(PORTFOLIO_TAG);
    return ok(null);
  });
}
