export const LEAD_STATUSES = ["new", "contacted", "proposal_sent", "won", "lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  proposal_sent: "Proposal sent",
  won: "Won",
  lost: "Lost",
};

export type Lead = {
  id: string;
  created_at: string;
  name: string;
  email: string;
  whatsapp: string | null;
  service: string;
  budget_range: string;
  timeline: string;
  description: string;
  country: string | null;
  source: Record<string, string | null>;
  budget_score: number;
  timeline_score: number;
  score: number;
  status: LeadStatus;
  position: number;
  follow_up_at: string | null; // YYYY-MM-DD
  status_changed_at: string;
  last_contacted_at: string | null;
  lost_reason: string | null;
  client_id: string | null; // set once converted (from clients.lead_id)
};

export const LEAD_COLUMNS =
  "id, created_at, name, email, whatsapp, service, budget_range, timeline, description, country, source, budget_score, timeline_score, score, status, position, follow_up_at, status_changed_at, last_contacted_at, lost_reason";

export type LeadNote = {
  id: string;
  created_at: string;
  body: string;
  author_id: string | null;
};
