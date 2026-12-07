"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deletePortfolioItem, reorderPortfolio, setPortfolioFlags } from "@/lib/portfolio/actions";
import { coverImage } from "@/lib/portfolio/cover";
import { categoryLabel } from "@/lib/portfolio/categories";
import type { PortfolioItem } from "@/lib/portfolio/types";
import { Cover } from "@/components/ui/Cover";
import { AdminHeader, Pill } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export function PortfolioManager({ initialItems }: { initialItems: PortfolioItem[] }) {
  const [items, setItems] = useState(initialItems);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const published = items.filter((i) => i.is_published).length;

  /** Optimistic flag toggle with rollback. */
  const toggle = (item: PortfolioItem, flag: "is_published" | "is_featured") => {
    const next = !item[flag];
    setItems((all) => all.map((i) => (i.id === item.id ? { ...i, [flag]: next } : i)));
    setError(null);
    startTransition(async () => {
      const res = await setPortfolioFlags(item.id, { [flag]: next });
      if (!res.ok) {
        setItems((all) => all.map((i) => (i.id === item.id ? { ...i, [flag]: !next } : i)));
        setError(res.error);
      }
    });
  };

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const before = items;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    setItems(next.map((i, n) => ({ ...i, sort_order: n + 1 })));
    startTransition(async () => {
      const res = await reorderPortfolio(next.map((i) => i.id));
      if (!res.ok) {
        setItems(before);
        setError(res.error);
      }
    });
  };

  const remove = (item: PortfolioItem) => {
    if (!window.confirm(`Delete "${item.title}" and its uploaded images? This can't be undone.`)) return;
    const before = items;
    setItems((all) => all.filter((i) => i.id !== item.id));
    startTransition(async () => {
      const res = await deletePortfolioItem(item.id);
      if (!res.ok) {
        setItems(before);
        setError(res.error);
      }
    });
  };

  return (
    <div className="flex flex-1 flex-col">
      <AdminHeader
        title="Portfolio"
        subtitle={`${published} published · ${items.length - published} hidden · order here = order on the site`}
        actions={
          <>
            <Link href="/portfolio" target="_blank" className="rounded-full border border-line px-4 py-2 text-sm hover:border-fg">
              View live ↗
            </Link>
            <Link href="/admin/portfolio/new" className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-fg hover:bg-accent-hover">
              New item
            </Link>
          </>
        }
      />

      <div className="px-4 py-5 sm:px-6">
        {error && <p role="alert" className="mb-4 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">{error}</p>}

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line px-6 py-16 text-center text-muted">
            No portfolio items yet. <Link href="/admin/portfolio/new" className="text-accent">Add your first project</Link>.
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((item, i) => (
              <li key={item.id}
                className={cn("grid grid-cols-[auto_1fr] items-center gap-4 rounded-2xl border border-line bg-surface p-3 sm:grid-cols-[auto_auto_1fr_auto]",
                  !item.is_published && "opacity-70")}>
                <div className="hidden flex-col sm:flex">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${item.title} up`}
                    className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-raised hover:text-fg disabled:opacity-20">▲</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Move ${item.title} down`}
                    className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-raised hover:text-fg disabled:opacity-20">▼</button>
                </div>
                <Link href={`/admin/portfolio/${item.id}`} className="relative block aspect-video w-28 overflow-hidden rounded-lg bg-bg sm:w-36">
                  <Cover src={coverImage(item)} alt="" sizes="144px" />
                </Link>
                <div className="col-span-2 min-w-0 sm:col-span-1">
                  <Link href={`/admin/portfolio/${item.id}`} className="font-semibold hover:text-accent">{item.title}</Link>
                  <p className="mt-0.5 truncate text-sm text-muted">
                    {categoryLabel(item.category)}
                    {item.client_name ? ` · ${item.client_name}` : ""}
                    {item.year ? ` · ${item.year}` : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {item.is_published ? <Pill tone="green">Published</Pill> : <Pill>Hidden</Pill>}
                    {item.is_featured && <Pill tone="amber">Featured on home</Pill>}
                  </div>
                </div>
                <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1 sm:justify-end">
                  <Toggle on={item.is_published} onClick={() => toggle(item, "is_published")} label={item.is_published ? "Unpublish" : "Publish"} />
                  <Toggle on={item.is_featured} onClick={() => toggle(item, "is_featured")} label={item.is_featured ? "Unfeature" : "Feature"} />
                  {item.is_published && (
                    <Link href={`/portfolio/${item.slug}`} target="_blank" className="rounded-full px-3 py-1.5 text-sm text-muted hover:text-fg">View ↗</Link>
                  )}
                  <button type="button" onClick={() => remove(item)} className="rounded-full px-3 py-1.5 text-sm text-muted hover:text-accent">Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick}
      className={cn("rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
        on ? "border-line text-muted hover:border-fg hover:text-fg" : "border-accent text-accent hover:bg-accent hover:text-accent-fg")}>
      {label}
    </button>
  );
}
