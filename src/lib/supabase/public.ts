import { createClient } from "@supabase/supabase-js";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";

/**
 * Cookie-less client for PUBLIC reads (published portfolio).
 * Safe to use inside "use cache" functions because it never touches
 * request data. RLS limits it to published items.
 */
export function createPublicClient() {
  return createClient(supabaseUrl, supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
