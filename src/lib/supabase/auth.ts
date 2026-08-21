import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

/**
 * Returns the current authenticated Supabase user, or `null`.
 *
 * Uses `supabase.auth.getUser()`, which re-validates the session against
 * Supabase's Auth server, rather than `getSession()`, which only reads the
 * (spoofable) local cookie — this is the "secure" check, safe to gate access
 * with. Memoized per request via React `cache()` so multiple Server
 * Components (header, page) calling this in the same render pass only hit
 * Supabase once.
 */
export const getAuthUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});
