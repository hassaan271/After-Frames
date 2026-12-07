import { siteConfig } from "@config";

export const serviceLabel = (key: string) =>
  siteConfig.enquiryServices.find((s) => s.key === key)?.label ?? key;

export const budget = (key: string) => siteConfig.budgets.find((b) => b.key === key);

export const timelineLabel = (key: string) =>
  siteConfig.timelines.find((t) => t.key === key)?.label ?? key;

const tz = siteConfig.adminTimeZone;

/** "7 Dec" / "7 Dec 2025": fixed time zone so server and browser render the same text. */
export function formatDate(iso: string, withYear = false) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: withYear ? "numeric" : undefined,
    timeZone: tz,
  }).format(new Date(iso));
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: tz,
  }).format(new Date(iso));
}

/** A plain YYYY-MM-DD date (follow-up) as "7 Dec". */
export function formatDay(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

/** Today as YYYY-MM-DD in the admin time zone. */
export function todayInAdminTz(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(now);
}
