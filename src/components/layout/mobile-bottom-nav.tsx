"use client";

import type { RealtimeChannel, RealtimePostgresInsertPayload } from "@supabase/supabase-js";
import { ClipboardList, Home, MessageCircle, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, use, useEffect, useState } from "react";

import { UserAvatar } from "@/components/profiles/user-avatar";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { subscribeToConversationRead } from "@/lib/messaging/unread-signal";
import type { Database } from "@/lib/supabase/database.types";
import { getRealtimeReadyClient } from "@/lib/supabase/realtime-client";
import { cn } from "@/lib/utils";

const NAV_ITEM_CLASS =
  "flex touch-manipulation flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[11px] font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50";

type MessageRow = Database["public"]["Tables"]["messages"]["Row"];
type UnreadCounts = { total: number; byConversationId: Record<string, number> };

function formatBadgeCount(count: number): string {
  return count > 9 ? "9+" : String(count);
}

/**
 * The Messages icon's unread badge (Phase 3B-5). Reads the initial counts
 * via `use(unreadCountPromise)` — streamed from `SiteHeader`, same
 * non-blocking pattern as `AdminMenuLink`'s `isAdminPromise` in
 * `header-shell.tsx` — then keeps it live for as long as this component
 * stays mounted via its own Realtime subscription, using the shared
 * `getRealtimeReadyClient()` helper (the same session-then-setAuth
 * sequencing already proven in `message-thread.tsx`, not a second Realtime
 * implementation). Scoped to `sender_id=neq.<currentUserId>` — this user's
 * own sent messages never count — and, like every other Realtime
 * subscriber in this app, the actual delivery boundary is the `messages`
 * SELECT RLS policy, not this filter: a connection that never completed
 * `setAuth()` correctly would receive nothing regardless of what's
 * requested here.
 *
 * Polish batch bug fix — state is now tracked per conversation
 * (`byConversationId`, the same shape `getUnreadMessageCounts` already
 * returns and this component previously discarded down to a single
 * `total`), with the displayed count derived from it. Previously this only
 * ever handled realtime *increments*, on the assumption that the whole
 * component remounted on every navigation and would therefore always
 * re-fetch a fresh, correct total — true before Phase 3B-8 hoisted
 * `SiteHeader`/`MobileBottomNav` into the root layout, false afterward:
 * once persistent, a conversation being read had no way to reach this
 * already-mounted instance, so the badge only ever grew until a full page
 * reload remounted it. `subscribeToConversationRead` (see
 * `src/lib/messaging/unread-signal.ts`) is what `MessageThread` now calls
 * on mount to close that gap — not a second read/unread mechanism,
 * `read_at` stays the only source of truth, this just tells an
 * already-mounted badge that a conversation it's counting was just read.
 *
 * Phase 3B-6: `activeConversationId` (derived from the URL — see
 * `MobileBottomNav` below) suppresses the increment for whichever
 * conversation the user is currently looking at. That message is still
 * marked read via `MessageThread`'s own realtime handler (the same
 * `markConversationMessagesRead` action, reused there), so this is purely
 * "don't count it," not a second read/unread mechanism.
 */
function MessagesUnreadBadge({
  unreadCountPromise,
  currentUserId,
  activeConversationId,
}: {
  unreadCountPromise: Promise<UnreadCounts>;
  currentUserId: string | null;
  activeConversationId: string | null;
}) {
  const initial = use(unreadCountPromise);
  const [counts, setCounts] = useState<Record<string, number>>(initial.byConversationId);
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

  useEffect(() => {
    return subscribeToConversationRead((conversationId) => {
      setCounts((prev) => {
        if (!(conversationId in prev)) return prev;
        const next = { ...prev };
        delete next[conversationId];
        return next;
      });
    });
  }, []);

  useEffect(() => {
    if (!currentUserId) return;

    let cancelled = false;
    let client: Awaited<ReturnType<typeof getRealtimeReadyClient>> | null = null;
    let channel: RealtimeChannel | null = null;

    async function subscribe() {
      const supabase = await getRealtimeReadyClient();
      if (cancelled) return;
      client = supabase;

      channel = supabase
        .channel(`unread-messages:${currentUserId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `sender_id=neq.${currentUserId}`,
          },
          (payload: RealtimePostgresInsertPayload<MessageRow>) => {
            if (payload.new.sender_id === currentUserId) return;
            const conversationId = payload.new.conversation_id;
            if (conversationId === activeConversationId) return;
            setCounts((prev) => ({ ...prev, [conversationId]: (prev[conversationId] ?? 0) + 1 }));
          },
        )
        .subscribe((status, err) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.error(`[MobileBottomNav] unread-badge realtime ${status}`, err);
          }
        });
    }

    void subscribe();

    return () => {
      cancelled = true;
      if (client && channel) {
        void client.removeChannel(channel);
      }
    };
  }, [currentUserId, activeConversationId]);

  if (total <= 0) return null;

  return (
    <span
      aria-hidden="true"
      className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white"
    >
      {formatBadgeCount(total)}
    </span>
  );
}

/**
 * Fixed mobile/tablet bottom navigation — matches the redesigned reference
 * layout exactly: Home | My Listings | (raised) Post | Messages | Profile.
 * "My Listings" is its own dedicated route as of Phase 3B-1 (`/my-listings`
 * — see `src/app/my-listings/page.tsx`), split out of `/account` as the
 * foundation for a future dedicated Messages page to sit alongside.
 * "Messages" points at the real `/messages` route (Phase 3B-3). The
 * separate one-shot Enquiries system (public.enquiries, ContactOwnerDialog)
 * still exists and is untouched, but its own /account destination and the
 * hamburger menu's link to it were removed in the polish batch — Property
 * Details' Message Owner is the intended flow now.
 *
 * The previous "Menu" slot (opening the hamburger Sheet) was dropped from
 * this bar entirely — the header's own hamburger trigger (always visible,
 * `md:hidden`, see `header-shell.tsx`) is still present and is now the only
 * way to open it, which the reference layout's fixed 5-icon bar assumes.
 * Saved Listings, previously here, moved into that hamburger menu instead
 * (see `header-shell.tsx`) so it isn't lost, just relocated.
 *
 * Desktop is untouched (`md:hidden`); the desktop header keeps its own
 * separate nav exactly as before.
 *
 * Hidden on listing detail pages: those already have their own fixed
 * bottom action bar (Bookmark/Reveal Phone/Contact Owner in
 * `ListingDetailActions`), and stacking two fixed-bottom bars would cover
 * each other.
 */
export function MobileBottomNav({
  isAuthenticated,
  currentUserId,
  unreadCountPromise,
  userDisplayName = null,
  userAvatarUrl = null,
}: {
  isAuthenticated: boolean;
  currentUserId: string | null;
  unreadCountPromise: Promise<UnreadCounts>;
  /** Only ever meaningful when `isAuthenticated` — swaps the Profile tab's icon for the user's real avatar when set. Visual only; every navigation/auth/realtime/unread code path below is unchanged. */
  userDisplayName?: string | null;
  userAvatarUrl?: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const requireAuth = useRequireAuth();

  // The conversation currently open, if any — derived straight from the
  // URL already available via usePathname() above, not a new global state
  // mechanism. Used so the badge below doesn't count a message the user is
  // already looking at.
  const activeConversationId = pathname.match(/^\/messages\/([^/]+)$/)?.[1] ?? null;

  // Phase 3B-9 (perf batch 2): "My Listings"/"Messages"/"Profile" are
  // <button onClick={...}> rather than <Link>, because they run
  // requireAuth() first (redirecting a signed-out visitor to the auth modal
  // instead of navigating) — a real <Link> would navigate immediately and
  // bypass that gate. That's also exactly why they get no automatic
  // Next.js hover/viewport prefetch. router.prefetch() gives the same
  // warmed-route benefit without touching the click-time gating logic, and
  // is skipped entirely while signed out so an anonymous visitor never
  // prefetches routes they can't reach without logging in first.
  useEffect(() => {
    if (!isAuthenticated) return;
    router.prefetch("/my-listings");
    router.prefetch("/messages");
    router.prefetch("/account");
  }, [isAuthenticated, router]);

  // Matches both /listings/[slug] (mock) and /listings/view/[id] (real) —
  // Batch 4 gives the real page its own fixed bottom action bar too (see
  // RealListingViewPage), so it now needs the same suppression its mock
  // sibling already had, for the same reason: stacking two fixed-bottom bars
  // would cover each other.
  const isListingDetail = /^\/listings\/(view\/)?[^/]+$/.test(pathname);
  if (isListingDetail) {
    return null;
  }

  const isHome = pathname === "/";
  const isAccount = pathname === "/account";

  function handlePost() {
    requireAuth(
      isAuthenticated,
      () => router.push("/list-your-land"),
      undefined,
      "/list-your-land",
    );
  }

  function handleMyListings() {
    requireAuth(isAuthenticated, () => router.push("/my-listings"), undefined, "/my-listings");
  }

  function handleMessages() {
    requireAuth(isAuthenticated, () => router.push("/messages"), undefined, "/messages");
  }

  function handleProfile() {
    requireAuth(isAuthenticated, () => router.push("/account"), undefined, "/account");
  }

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/95 backdrop-blur-sm [padding-bottom:env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="grid grid-cols-5 items-end px-1 pt-1.5">
        <Link
          href="/"
          aria-current={isHome ? "page" : undefined}
          className={cn(NAV_ITEM_CLASS, isHome ? "text-primary" : "text-muted-foreground")}
        >
          <Home className="size-5" aria-hidden="true" />
          Home
        </Link>

        <button
          type="button"
          onClick={handleMyListings}
          className={cn(NAV_ITEM_CLASS, "text-muted-foreground")}
        >
          <ClipboardList className="size-5" aria-hidden="true" />
          My Listings
        </button>

        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={handlePost}
            aria-label="Post a listing"
            className="relative -mt-6 flex size-14 touch-manipulation items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 outline-none transition-transform active:scale-95 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Plus className="size-6" aria-hidden="true" />
          </button>
          <span className="mt-1 text-[11px] font-semibold text-primary">Post</span>
        </div>

        <button
          type="button"
          onClick={handleMessages}
          className={cn(NAV_ITEM_CLASS, "text-muted-foreground")}
        >
          <span className="relative">
            <MessageCircle className="size-5" aria-hidden="true" />
            <Suspense fallback={null}>
              <MessagesUnreadBadge
                unreadCountPromise={unreadCountPromise}
                currentUserId={currentUserId}
                activeConversationId={activeConversationId}
              />
            </Suspense>
          </span>
          Messages
        </button>

        <button
          type="button"
          onClick={handleProfile}
          aria-current={isAccount ? "page" : undefined}
          className={cn(NAV_ITEM_CLASS, isAccount ? "text-primary" : "text-muted-foreground")}
        >
          {/* Real avatar when the user has one; UserAvatar's own built-in
              initials fallback otherwise — same component the hamburger
              menu and messaging already use, just at a smaller size here.
              Purely visual: click/navigation (handleProfile), active-route
              state (isAccount), and everything else on this button is
              unchanged. */}
          <UserAvatar avatarUrl={userAvatarUrl} name={userDisplayName} size="sm" />
          Profile
        </button>
      </div>
    </nav>
  );
}
