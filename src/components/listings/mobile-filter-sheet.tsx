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

export function MobileFilterSheet({
  states,
  filters,
  sort,
}: {
  states: string[];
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
        className="gap-1.5 lg:hidden"
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal className="size-4" aria-hidden="true" />
        Filters
      </Button>
      <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
        <form action="/listings" method="get" className="flex flex-col gap-6">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className="px-4">
            <FilterFields states={states} filters={filters} />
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
