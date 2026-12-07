"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/clients", label: "Clients" },
  { href: "/admin/portfolio", label: "Portfolio" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex items-center gap-1 overflow-x-auto text-sm [scrollbar-width:none]">
      {ITEMS.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 font-medium transition-colors",
              active ? "bg-surface-raised text-fg" : "text-muted hover:text-fg",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Static fallback while the pathname resolves. */
export function AdminNavFallback() {
  return (
    <nav aria-label="Admin" className="flex items-center gap-1 text-sm">
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href} className="shrink-0 rounded-full px-3 py-1.5 font-medium text-muted">
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
