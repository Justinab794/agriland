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
 *
 * Phase 3A: `isCurrentUserAdmin()` is deliberately NOT awaited here. It's a
 * separate network round trip (a real Supabase query via the privileged
 * admin client, on top of the auth check) that was previously blocking
 * this component — and therefore every page that renders it — purely to
 * decide whether to show one cosmetic "Admin" link in the hamburger menu.
 * The promise is instead handed to `HeaderShell`, which resolves it inside
 * its own `<Suspense>` boundary (see header-shell.tsx) so the rest of the
 * header renders immediately and the Admin link streams in a moment later
 * for the rare signed-in-admin case. This changes nothing about *whether*
 * the check runs or what it returns — only when the page waits for it.
 * The actual security boundary is unaffected: `/admin` and every admin
 * Server Action independently re-verify `isCurrentUserAdmin()` on every
 * request regardless of what this component shows or hides.
 */
export async function SiteHeader() {
  const user = await getAuthUser();
  const isAuthenticated = Boolean(user);
  const isAdminPromise: Promise<boolean> = isAuthenticated
    ? isCurrentUserAdmin()
    : Promise.resolve(false);

  return (
    <>
      <HeaderShell isAuthenticated={isAuthenticated} isAdminPromise={isAdminPromise} />
      <MobileBottomNav isAuthenticated={isAuthenticated} />
    </>
  );
}
