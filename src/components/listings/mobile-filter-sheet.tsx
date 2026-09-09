"use client";

import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { FilterFields } from "@/components/listings/filter-fields";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { ListingFilters, SortOption } from "@/lib/listings/types";
import { cn } from "@/lib/utils";

/**
 * The "Filters" trigger for `/listings` — opens the full `FilterFields`
 * set (deal type, land type, state, size, price, land features) in a
 * bottom sheet. Visual redesign batch: this is now the *only* way to open
 * that full filter form at every breakpoint (the `lg:hidden` that used to
 * scope this to mobile-only, alongside a separate always-visible desktop
 * `FilterSidebar`, is gone) — `/listings` no longer renders a persistent
 * desktop sidebar, in favor of the same compact horizontal controls row
 * (Filters button + quick State/Land type selects + Sort) on every screen
 * size, closer to how a real marketplace search bar behaves. No filtering
 * logic changed: this still submits the exact same `FilterFields` form to
 * `/listings` via a plain GET, so every existing query param/behavior is
 * unchanged — only where the trigger renders and how wide the sheet is
 * did. `sm:mx-auto sm:max-w-md` centers and caps the sheet's width once
 * there's room to; `inset-x-0` (from the shared bottom-sheet styles) plus
 * a capped `max-width` is what makes the auto margins split evenly rather
 * than the panel just being pinned edge-to-edge on a wide viewport.
 */
export function MobileFilterSheet({
  filters,
  sort,
}: {
  filters: ListingFilters;
  sort: SortOption;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-1.5"
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal className="size-4" aria-hidden="true" />
        Filters
      </Button>
      <SheetContent
        side="bottom"
        className="max-h-[85vh] overflow-y-auto sm:mx-auto sm:max-w-md sm:rounded-t-2xl"
      >
        <form action="/listings" method="get" className="flex flex-col gap-6">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className="px-4">
            <FilterFields filters={filters} />
          </div>
          {filters.query && <input type="hidden" name="q" value={filters.query} />}
          {sort !== "relevance" && <input type="hidden" name="sort" value={sort} />}
          <SheetFooter className="flex-row gap-2">
            <Link
              href="/listings"
              className={cn(buttonVariants({ variant: "outline" }), "flex-1")}
            >
              Clear
            </Link>
            <Button type="submit" className="flex-1">
              Apply
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
