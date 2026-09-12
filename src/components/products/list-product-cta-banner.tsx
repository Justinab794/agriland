"use client";

import { ChevronRight, Sprout } from "lucide-react";
import { useRouter } from "next/navigation";

import { useRequireAuth } from "@/hooks/use-require-auth";

/**
 * The primary "become a vendor" CTA on `/products` (Agri Products & Prices
 * UX revision) — the marketplace itself is the entry point for this
 * capability now, not a second header-level nav button beside "List Your
 * Land" (see the header nav changes in this same batch). Signed-out
 * visitors go through the existing auth-modal + `redirectTo` resume pattern
 * (same mechanism `ListYourLandCta` uses), landing on `/list-product`
 * automatically after login.
 */
export function ListProductCtaBanner({ isAuthenticated }: { isAuthenticated: boolean }) {
  const requireAuth = useRequireAuth();
  const router = useRouter();

  function handleClick() {
    requireAuth(isAuthenticated, () => router.push("/list-product"), undefined, "/list-product");
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="group flex w-full touch-manipulation items-center gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 text-left transition-colors hover:bg-primary/10 sm:p-5"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Sprout className="size-5" aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-semibold text-foreground sm:text-base">
          Sell your agricultural products
        </span>
        <span className="text-xs text-muted-foreground sm:text-sm">
          List Your Product — free, and live as soon as you publish.
        </span>
      </span>
      <ChevronRight
        aria-hidden="true"
        className="size-5 shrink-0 text-primary transition-transform duration-200 group-hover:translate-x-0.5"
      />
    </button>
  );
}
