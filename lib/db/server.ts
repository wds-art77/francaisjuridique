import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { serviceRoleKey, supabaseConfig } from "@/lib/env";

/** Client acting as the signed-in user. Every query is subject to RLS. */
export async function createUserClient() {
  const config = supabaseConfig();
  if (!config) return null;
  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component: cookies are refreshed in proxy.ts instead.
        }
      },
    },
  });
}

/**
 * Service-role client. Bypasses RLS, so it is used only for three narrow
 * jobs after the caller has been authorised: budget reservation and
 * settlement, invitations, and revocations.
 */
export function createServiceClient() {
  const config = supabaseConfig();
  const key = serviceRoleKey();
  if (!config || !key) return null;
  return createSupabaseClient(config.url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
