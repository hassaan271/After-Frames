import "server-only";
import { getAdmin } from "@/lib/auth";

export type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };

export const SESSION_EXPIRED = {
  ok: false,
  error: "Your session has expired. Refresh the page and sign in again.",
} as const;

export const ok = <T,>(data: T): Result<T> => ({ ok: true, data });
export const fail = (error: string): Result<never> => ({ ok: false, error });

type Admin = NonNullable<Awaited<ReturnType<typeof getAdmin>>>;

/** Runs `fn` only for a verified admin; otherwise returns SESSION_EXPIRED. */
export async function withAdmin<T>(fn: (admin: Admin) => Promise<Result<T>>): Promise<Result<T>> {
  const admin = await getAdmin();
  if (!admin) return SESSION_EXPIRED;
  try {
    return await fn(admin);
  } catch (e) {
    console.error("[admin action]", e);
    return fail("Something went wrong. Please try again.");
  }
}

export type ActivityEntity = "lead" | "client" | "project" | "portfolio_item" | "note";

/** Best-effort activity log for the dashboard (never blocks the action). */
export async function logActivity(
  admin: Admin,
  entity_type: ActivityEntity,
  entity_id: string,
  action: string,
  meta: Record<string, unknown> = {},
) {
  const { error } = await admin.supabase
    .from("activity")
    .insert({ entity_type, entity_id, action, meta, actor_id: admin.user.id });
  if (error) console.warn("[activity] not logged:", error.message);
}
