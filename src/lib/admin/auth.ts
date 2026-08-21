import "server-only";

import { createAdminClient } from "@/lib/supabase/admin-client";
import { getAuthUser } from "@/lib/supabase/auth";

/**
 * True only if the current session belongs to a user with a row in
 * `public.admins`. That table has no RLS policy granting `authenticated`
 * any access at all, so this is the *only* way — client or server — to
 * determine admin status; there is no RLS shortcut. Every admin route and
 * every admin Server Action must call this independently and check the
 * result server-side; a hidden nav link is not a security boundary.
 */
export async function isCurrentUserAdmin(): Promise<boolean> {
  const user = await getAuthUser();
  if (!user) return false;

  // Fails closed (not-admin) on any failure — including createAdminClient()
  // itself throwing (e.g. SUPABASE_SECRET_KEY not configured yet). Unlike
  // isUserSuspended's fail-open design, this is a security gate: an
  // inability to verify admin status must never be treated as "is admin."
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw error;
    return data !== null;
  } catch (error) {
    console.error("isCurrentUserAdmin: lookup failed", error);
    return false;
  }
}
