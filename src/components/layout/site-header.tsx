import { HeaderShell } from "@/components/layout/header-shell";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { isCurrentUserAdmin } from "@/lib/admin/auth";
import { getUnreadMessageCounts } from "@/lib/messaging/queries";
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
 *
 * `unreadCountPromise` follows the exact same not-awaited-here pattern for
 * the same reason: it's another secondary Supabase round trip that
 * shouldn't hold up the header. `MobileBottomNav` resolves it inside its
 * own `<Suspense>` boundary and keeps it live afterward via Realtime — see
 * mobile-bottom-nav.tsx.
 */
export async function SiteHeader() {
  const user = await getAuthUser();
  const isAuthenticated = Boolean(user);
  const isAdminPromise: Promise<boolean> = isAuthenticated
    ? isCurrentUserAdmin()
    : Promise.resolve(false);
  const unreadCountPromise = user
    ? getUnreadMessageCounts(user.id)
    : Promise.resolve({ total: 0, byConversationId: {} });

  return (
    <>
      <HeaderShell isAuthenticated={isAuthenticated} isAdminPromise={isAdminPromise} />
      <MobileBottomNav
        isAuthenticated={isAuthenticated}
        currentUserId={user?.id ?? null}
        unreadCountPromise={unreadCountPromise}
      />
    </>
  );
}
