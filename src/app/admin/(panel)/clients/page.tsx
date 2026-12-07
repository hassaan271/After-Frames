import type { Metadata } from "next";
import { Suspense } from "react";
import { getClients } from "@/lib/clients/queries";
import { ClientsList } from "@/components/admin/clients/ClientsList";
import { AdminSkeleton } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Clients" };

export default function ClientsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Clients />
    </Suspense>
  );
}

async function Clients() {
  const clients = await getClients();
  return <ClientsList clients={clients} />;
}
