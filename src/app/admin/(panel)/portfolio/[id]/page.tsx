import type { Metadata } from "next";
import { Suspense } from "react";
import { getPortfolioForEdit } from "@/lib/portfolio/admin";
import { PortfolioForm } from "@/components/admin/portfolio/PortfolioForm";
import { AdminSkeleton } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Edit portfolio item" };

export default function EditPortfolioItemPage(props: PageProps<"/admin/portfolio/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Edit params={props.params} />
    </Suspense>
  );
}

async function Edit({ params }: Pick<PageProps<"/admin/portfolio/[id]">, "params">) {
  const { id } = await params;
  const item = await getPortfolioForEdit(id);
  return <PortfolioForm key={item.id} item={item} />;
}
