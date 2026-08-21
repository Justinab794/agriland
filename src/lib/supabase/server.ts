import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

import { getSupabaseEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Supabase client for use in Server Components, Server Actions, and Route
 * Handlers. Typed against `Database` (see `database.types.ts`) so
 * `listings`/`listing_images` reads and writes are checked at compile time.
 *
 * `setAll` is wrapped in try/catch because Server Components cannot write
 * cookies. That's fine as long as session refresh also happens elsewhere
 * (e.g. in `proxy.ts`) once auth is built — this file does not implement
 * session refresh itself.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, publishableKey } = getSupabaseEnv();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component; ignored by design (see above).
        }
      },
    },
  });
}
