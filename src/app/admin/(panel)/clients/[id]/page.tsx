import type { Metadata } from "next";
import { Suspense } from "react";
import { getClientDetail } from "@/lib/clients/queries";
import { ClientDetail } from "@/components/admin/clients/ClientDetail";
import { AdminSkeleton } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Client" };

export default function ClientPage(props: PageProps<"/admin/clients/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Detail params={props.params} />
    </Suspense>
  );
}

async function Detail({ params }: Pick<PageProps<"/admin/clients/[id]">, "params">) {
  const { id } = await params;
  const { client, projects, lead } = await getClientDetail(id);
  return <ClientDetail key={client.id} client={client} projects={projects} lead={lead} />;
}
