"use client";

import { ChevronRight, Wrench } from "lucide-react";
import { useRouter } from "next/navigation";

import { useRequireAuth } from "@/hooks/use-require-auth";

/**
 * The primary "list your equipment/service" CTA on `/equipment-services` —
 * mirrors `ListProductCtaBanner` exactly: the marketplace itself is the
 * entry point, not a header-level button (see the navigation integration
 * in `header-shell.tsx`/`category-shortcuts.tsx`). Signed-out visitors go
 * through the existing auth-modal + `redirectTo` resume pattern.
 */
export function ListEquipmentServiceCtaBanner({ isAuthenticated }: { isAuthenticated: boolean }) {
  const requireAuth = useRequireAuth();
  const router = useRouter();

  function handleClick() {
    requireAuth(isAuthenticated, () => router.push("/list-equipment-service"), undefined, "/list-equipment-service");
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="group flex w-full touch-manipulation items-center gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 text-left transition-colors hover:bg-primary/10 sm:p-5"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Wrench className="size-5" aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-semibold text-foreground sm:text-base">
          List your equipment or service
        </span>
        <span className="text-xs text-muted-foreground sm:text-sm">
          Free to list — reach farmers and vendors across India.
        </span>
      </span>
      <ChevronRight
        aria-hidden="true"
        className="size-5 shrink-0 text-primary transition-transform duration-200 group-hover:translate-x-0.5"
      />
    </button>
  );
}
