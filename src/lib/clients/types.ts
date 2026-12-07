export const CLIENT_STATUSES = ["active", "on_hold", "past"] as const;
export type ClientStatus = (typeof CLIENT_STATUSES)[number];
export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  active: "Active",
  on_hold: "On hold",
  past: "Past",
};

export const PROJECT_STATUSES = ["planning", "in_progress", "review", "delivered", "cancelled"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: "Planning",
  in_progress: "In progress",
  review: "In review",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const CURRENCIES = ["INR", "USD", "GBP", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export type Client = {
  id: string;
  created_at: string;
  name: string;
  company: string | null;
  email: string | null;
  whatsapp: string | null;
  country: string | null;
  website: string | null;
  status: ClientStatus;
  lead_id: string | null;
};

export type Project = {
  id: string;
  created_at: string;
  client_id: string;
  title: string;
  service: string | null;
  status: ProjectStatus;
  amount: number | null;
  currency: Currency | null;
  start_date: string | null;
  due_date: string | null;
  delivered_at: string | null;
};

export const CLIENT_COLUMNS = "id, created_at, name, company, email, whatsapp, country, website, status, lead_id";
export const PROJECT_COLUMNS =
  "id, created_at, client_id, title, service, status, amount, currency, start_date, due_date, delivered_at";

export function formatMoney(amount: number | null, currency: Currency | null) {
  if (amount == null || !currency) return null;
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
