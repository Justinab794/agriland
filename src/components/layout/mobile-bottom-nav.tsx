"use client";

import { ClipboardList, Home, MessageCircle, Plus, User } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useRequireAuth } from "@/hooks/use-require-auth";
import { cn } from "@/lib/utils";

const NAV_ITEM_CLASS =
  "flex touch-manipulation flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[11px] font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Fixed mobile/tablet bottom navigation — matches the redesigned reference
 * layout exactly: Home | My Listings | (raised) Post | Messages | Profile.
 * "My Listings" is its own dedicated route as of Phase 3B-1 (`/my-listings`
 * — see `src/app/my-listings/page.tsx`), split out of `/account` as the
 * foundation for a future dedicated Messages page to sit alongside.
 * "Messages" still points at the anchor-scoped Enquiries section inside
 * `/account` (`id="enquiries"`) for now — real messaging is Phase 3B-2, not
 * yet built, so this app isn't inventing a `/messages` route ahead of the
 * feature actually existing.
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
export function MobileBottomNav({ isAuthenticated }: { isAuthenticated: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const requireAuth = useRequireAuth();

  const isListingDetail = /^\/listings\/[^/]+$/.test(pathname);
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
    requireAuth(isAuthenticated, () => router.push("/my-listings"));
  }

  function handleMessages() {
    requireAuth(isAuthenticated, () => router.push("/account#enquiries"));
  }

  function handleProfile() {
    requireAuth(isAuthenticated, () => router.push("/account"));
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
          <MessageCircle className="size-5" aria-hidden="true" />
          Messages
        </button>

        <button
          type="button"
          onClick={handleProfile}
          aria-current={isAccount ? "page" : undefined}
          className={cn(NAV_ITEM_CLASS, isAccount ? "text-primary" : "text-muted-foreground")}
        >
          <User className="size-5" aria-hidden="true" />
          Profile
        </button>
      </div>
    </nav>
  );
}
