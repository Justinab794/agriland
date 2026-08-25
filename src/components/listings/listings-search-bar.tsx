import { Search } from "lucide-react";

import { SearchInput } from "@/components/listings/search-input";
import { Button } from "@/components/ui/button";
import type { ListingSearchParams } from "@/lib/listings/query-params";

/**
 * The search bar at the top of `/listings` (Phase 3H-A) — same styling and
 * same `q` param as `HomeSearchBar`, but native/server-renderable (no
 * client state) since, unlike the homepage, this page already knows the
 * current query string and just needs to preserve it. Every existing
 * search param except `q` itself is carried forward as a hidden field, so
 * typing a new keyword here narrows the current results instead of
 * silently discarding whatever filters/sort are already applied — the
 * exact same "don't clobber other params" behavior `MobileFilterSheet`
 * already relies on for its own `sort` hidden field.
 */
export function ListingsSearchBar({ searchParams }: { searchParams: ListingSearchParams }) {
  const preserved = Object.entries(searchParams).filter(([key]) => key !== "q");

  return (
    <form
      action="/listings"
      method="get"
      className="flex w-full items-center gap-2 rounded-full bg-card p-2 shadow-md ring-1 ring-primary/15"
    >
      <Search
        className="ml-2 size-4 shrink-0 text-muted-foreground sm:size-5"
        aria-hidden="true"
      />
      <SearchInput
        name="q"
        defaultValue={typeof searchParams.q === "string" ? searchParams.q : ""}
        placeholder="Search land, location or keyword..."
        ariaLabel="Search land, location or keyword"
        className="h-9 border-none bg-transparent text-sm shadow-none focus-visible:ring-0"
      />
      {preserved.map(([key, value]) =>
        (Array.isArray(value) ? value : [value]).map(
          (single, index) =>
            single !== undefined && (
              <input key={`${key}-${index}`} type="hidden" name={key} value={single} />
            ),
        ),
      )}
      <Button
        type="submit"
        size="icon-lg"
        className="shrink-0 touch-manipulation rounded-full"
        aria-label="Search"
      >
        <Search className="size-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
