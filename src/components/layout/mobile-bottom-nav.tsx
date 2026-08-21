"use client";

import { Heart, Home, Menu, Search, Sprout } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useMobileMenu } from "@/components/layout/mobile-menu-provider";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { cn } from "@/lib/utils";

const NAV_ITEM_CLASS =
  "flex touch-manipulation flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[11px] font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Fixed mobile/tablet bottom navigation — the primary way to discover
 * marketplace actions on a phone, instead of requiring the hamburger menu
 * for everything. Desktop is untouched (`md:hidden`); the desktop header
 * keeps its own separate nav exactly as before.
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
  const { openMenu } = useMobileMenu();

  const isListingDetail = /^\/listings\/[^/]+$/.test(pathname);
  if (isListingDetail) {
    return null;
  }

  const isHome = pathname === "/";
  const isSearch = pathname === "/listings" || pathname.startsWith("/listings?");

  function handleListLand() {
    requireAuth(
      isAuthenticated,
      () => router.push("/list-your-land"),
      undefined,
      "/list-your-land",
    );
  }

  function handleSaved() {
    requireAuth(isAuthenticated, () => router.push("/saved"));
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

        <Link
          href="/listings"
          aria-current={isSearch ? "page" : undefined}
          className={cn(NAV_ITEM_CLASS, isSearch ? "text-primary" : "text-muted-foreground")}
        >
          <Search className="size-5" aria-hidden="true" />
          Search
        </Link>

        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={handleListLand}
            aria-label="List Land — free"
            className="relative -mt-6 flex size-14 touch-manipulation items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 outline-none transition-transform active:scale-95 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Sprout className="size-6" aria-hidden="true" />
            <span className="absolute -top-1.5 right-0 rounded-full bg-accent px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-accent-foreground uppercase">
              Free
            </span>
          </button>
          <span className="mt-1 text-[11px] font-semibold text-primary">List Land</span>
        </div>

        <button
          type="button"
          onClick={handleSaved}
          className={cn(NAV_ITEM_CLASS, "text-muted-foreground")}
        >
          <Heart className="size-5" aria-hidden="true" />
          Saved
        </button>

        <button
          type="button"
          onClick={openMenu}
          className={cn(NAV_ITEM_CLASS, "text-muted-foreground")}
        >
          <Menu className="size-5" aria-hidden="true" />
          Menu
        </button>
      </div>
    </nav>
  );
}
