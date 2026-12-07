import type { Metadata } from "next";
import { Suspense } from "react";
import { getBoardLeads } from "@/lib/leads/admin-queries";
import { todayInAdminTz } from "@/lib/leads/labels";
import { LeadsBoard } from "@/components/admin/LeadsBoard";
import { LEAD_STATUSES } from "@/lib/leads/types";

export const metadata: Metadata = { title: "Leads" };

export default function LeadsPage() {
  return (
    <Suspense fallback={<BoardSkeleton />}>
      <Board />
    </Suspense>
  );
}

async function Board() {
  const leads = await getBoardLeads(); // verifies admin; redirects to login otherwise
  return <LeadsBoard initialLeads={leads} today={todayInAdminTz()} />;
}

function BoardSkeleton() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="border-b border-line px-4 py-5 sm:px-6">
        <div className="h-8 w-32 animate-pulse rounded bg-surface-raised" />
        <div className="mt-2 h-4 w-64 animate-pulse rounded bg-surface" />
      </div>
      <div className="flex gap-4 overflow-hidden px-4 py-5 sm:px-6">
        {LEAD_STATUSES.map((s) => (
          <div key={s} className="h-96 w-72 shrink-0 animate-pulse rounded-2xl border border-line bg-surface/50 lg:flex-1" />
        ))}
      </div>
    </div>
  );
}
