import Link from "next/link";

import { FilterFields } from "@/components/listings/filter-fields";
import { Button, buttonVariants } from "@/components/ui/button";
import type { ListingFilters, SortOption } from "@/lib/listings/types";
import { cn } from "@/lib/utils";

export function FilterSidebar({
  states,
  filters,
  sort,
}: {
  states: string[];
  filters: ListingFilters;
  sort: SortOption;
}) {
  return (
    <form
      action="/listings"
      method="get"
      className="hidden w-full max-w-[280px] shrink-0 flex-col gap-6 self-start rounded-xl border border-border/80 p-5 lg:flex"
    >
      <h2 className="font-semibold text-foreground">Filters</h2>
      <FilterFields states={states} filters={filters} />
      {filters.query && <input type="hidden" name="q" value={filters.query} />}
      {sort !== "relevance" && <input type="hidden" name="sort" value={sort} />}
      <div className="flex flex-col gap-2">
        <Button type="submit" className="w-full">
          Apply filters
        </Button>
        <Link href="/listings" className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
          Clear filters
        </Link>
      </div>
    </form>
  );
}
