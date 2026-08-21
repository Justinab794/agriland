import { HeaderShell } from "@/components/layout/header-shell";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { isCurrentUserAdmin } from "@/lib/admin/auth";
import { getAuthUser } from "@/lib/supabase/auth";

/**
 * Renders the persistent app chrome that depends on auth state: the
 * desktop/mobile header and the mobile-only bottom navigation. Kept
 * together so every page gets both from one import, and `getAuthUser()`
 * (already `cache()`-memoized) is only requested once per request either
 * way.
 */
export async function SiteHeader() {
  const user = await getAuthUser();
  const isAuthenticated = Boolean(user);
  // Only worth checking once we know there's a session at all —
  // isCurrentUserAdmin() already returns false immediately for a signed-out
  // visitor, but skipping the (privileged-client) call entirely here avoids
  // it running on every single page load for the common signed-out case.
  const isAdmin = isAuthenticated && (await isCurrentUserAdmin());

  return (
    <>
      <HeaderShell isAuthenticated={isAuthenticated} isAdmin={isAdmin} />
      <MobileBottomNav isAuthenticated={isAuthenticated} />
    </>
  );
}
