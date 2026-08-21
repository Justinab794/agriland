import { HeaderShell } from "@/components/layout/header-shell";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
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

  return (
    <>
      <HeaderShell isAuthenticated={isAuthenticated} />
      <MobileBottomNav isAuthenticated={isAuthenticated} />
    </>
  );
}
