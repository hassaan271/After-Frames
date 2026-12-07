import Link from "next/link";
import { Suspense } from "react";
import { LogoMark } from "@/components/layout/Logo";
import { AdminNav, AdminNavFallback } from "@/components/admin/AdminNav";
import { getAdmin } from "@/lib/auth";
import { signOut } from "@/lib/auth-actions";

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="flex h-14 items-center gap-6 px-4 sm:px-6">
          <Link href="/admin" className="flex shrink-0 items-center gap-2.5" aria-label="Admin home">
            <LogoMark className="h-6" />
            <span className="hidden font-display text-sm font-bold uppercase tracking-[0.12em] sm:inline">Admin</span>
          </Link>
          <Suspense fallback={<AdminNavFallback />}>
            <AdminNav />
          </Suspense>
          <div className="ml-auto flex items-center gap-3">
            <Suspense fallback={<span className="h-4 w-32 animate-pulse rounded bg-surface-raised" />}>
              <CurrentUser />
            </Suspense>
            <Link href="/" className="hidden text-sm text-muted hover:text-fg sm:inline">View site ↗</Link>
          </div>
        </div>
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}

async function CurrentUser() {
  const admin = await getAdmin();
  if (!admin) return null;
  return (
    <form action={signOut} className="flex items-center gap-3">
      <span className="hidden max-w-48 truncate text-sm text-muted md:inline">{admin.user.email}</span>
      <button type="submit" className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:border-fg">
        Sign out
      </button>
    </form>
  );
}
