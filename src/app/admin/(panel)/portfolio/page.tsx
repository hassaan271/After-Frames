import type { Metadata } from "next";
import { Suspense } from "react";
import { listAllPortfolio } from "@/lib/portfolio/admin";
import { PortfolioManager } from "@/components/admin/portfolio/PortfolioManager";
import { AdminSkeleton } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Portfolio" };

export default function PortfolioAdminPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <List />
    </Suspense>
  );
}

async function List() {
  const items = await listAllPortfolio();
  return <PortfolioManager initialItems={items} />;
}
