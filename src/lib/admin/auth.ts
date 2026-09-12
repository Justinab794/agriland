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

export type RequireAdminResult =
  | { ok: true; adminUserId: string }
  | { ok: false; message: string };

/**
 * Shared guard for every admin Server Action (Pre-Launch Admin Foundation)
 * — re-verifies both sign-in and admin membership independently of
 * whatever the calling page/UI already checked, since page-level gating is
 * never the real security boundary. Every mutating admin action across
 * `src/lib/admin/*.ts` calls this first, instead of re-deriving its own
 * copy of the same two checks.
 */
export async function requireAdminUser(): Promise<RequireAdminResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) {
    return { ok: false, message: "You don't have permission to do this." };
  }
  return { ok: true, adminUserId: user.id };
}
