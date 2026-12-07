import "server-only";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";

export type AdminUser = { id: string; email: string };

/**
 * Data Access Layer for the admin area.
 * Verifies the session JWT and the admin role (app_metadata.role = "admin").
 * Reads cookies, so call it only in request-time code (inside <Suspense>,
 * Server Actions or Route Handlers).
 */
export async function getAdmin() {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims) return null;

  const role = (claims.app_metadata as { role?: string } | undefined)?.role;
  if (role !== "admin") return null;

  return {
    supabase,
    user: { id: claims.sub, email: (claims.email as string | undefined) ?? "" } satisfies AdminUser,
  };
}

/** Same as getAdmin(), but redirects to the login page when not an admin. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
