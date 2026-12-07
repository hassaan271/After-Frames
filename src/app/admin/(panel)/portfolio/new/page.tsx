import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { PortfolioForm } from "@/components/admin/portfolio/PortfolioForm";
import { AdminSkeleton } from "@/components/admin/ui";

export const metadata: Metadata = { title: "New portfolio item" };

export default function NewPortfolioItemPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <NewForm />
    </Suspense>
  );
}

async function NewForm() {
  await requireAdmin();
  await connection();
  return <PortfolioForm newId={crypto.randomUUID()} />;
}
