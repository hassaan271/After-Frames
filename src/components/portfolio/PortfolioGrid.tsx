"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { siteConfig } from "@config";
import type { PortfolioItem } from "@/lib/portfolio/types";
import { categoryLabel } from "@/lib/portfolio/categories";
import { PortfolioCard } from "./PortfolioCard";
import { cn } from "@/lib/utils";

const ALL = "all";
const noopSubscribe = () => () => {};

/** Filterable grid. The active filter is mirrored in ?category= for shareable links. */
export function PortfolioGrid({ items }: { items: PortfolioItem[] }) {
  // Initial filter comes from ?category= (read on the client; server renders "All").
  const fromUrl = useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(window.location.search).get("category"),
    () => null,
  );
  const [picked, setPicked] = useState<string | null>(null);
  const urlValid = fromUrl && siteConfig.portfolioCategories.some((c) => c.key === fromUrl);
  const active = picked ?? (urlValid ? fromUrl : ALL);

  const select = (key: string) => {
    setPicked(key);
    const url = new URL(window.location.href);
    if (key === ALL) url.searchParams.delete("category");
    else url.searchParams.set("category", key);
    window.history.replaceState(null, "", url);
  };

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const i of items) map.set(i.category, (map.get(i.category) ?? 0) + 1);
    return map;
  }, [items]);

  const chips = [
    { key: ALL, label: "All", count: items.length },
    ...siteConfig.portfolioCategories
      .map((c) => ({ key: c.key as string, label: c.label as string, count: counts.get(c.key) ?? 0 }))
      .filter((c) => c.count > 0),
  ];

  const visible = active === ALL ? items : items.filter((i) => i.category === active);

  return (
    <div>
      <div
        role="tablist"
        aria-label="Filter by category"
        className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {chips.map((chip) => (
          <button
            key={chip.key}
            role="tab"
            aria-selected={active === chip.key}
            onClick={() => select(chip.key)}
            className={cn(
              "relative isolate shrink-0 rounded-full border px-5 py-2.5 text-sm font-medium transition-colors duration-300",
              active === chip.key
                ? "border-accent text-accent-fg"
                : "border-line text-muted hover:border-fg hover:text-fg",
            )}
          >
            {active === chip.key && (
              <motion.span
                layoutId="chip-bg"
                className="absolute inset-0 -z-10 rounded-full bg-accent"
                transition={{ type: "spring", stiffness: 400, damping: 34 }}
              />
            )}
            {chip.label}
            <span className="ml-1.5 tabular-nums opacity-60">{chip.count}</span>
          </button>
        ))}
      </div>

      <motion.ul layout className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {visible.map((item, i) => (
            <motion.li
              key={item.id}
              layout
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.5, delay: Math.min(i, 6) * 0.04, ease: [0.22, 1, 0.36, 1] }}
            >
              <PortfolioCard item={item} categoryLabel={categoryLabel(item.category)} priority={i < 3} />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>

      {visible.length === 0 && (
        <p className="py-24 text-center text-muted">No projects in this category yet.</p>
      )}
    </div>
  );
}
