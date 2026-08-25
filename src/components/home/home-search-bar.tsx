import { Search } from "lucide-react";

import { SearchInput } from "@/components/listings/search-input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { INDIA_STATES, INDIA_UNION_TERRITORIES } from "@/lib/geography/india";
import { ANY_VALUE } from "@/lib/listings/query-params";

/**
 * Homepage search bar (Phase 3H-A, refined in 3H-A cleanup; location
 * options replaced with canonical geography in Phase 3H-B). Submits a
 * native GET to `/listings`, reusing the exact same query params
 * `/listings` already parses (`q` → free-text search, `state` → exact-state
 * filter — see `parseListingSearchParams` / `searchPublishedListings`), so
 * "All India" (the `ANY_VALUE` sentinel, omitted from the querystring) and
 * every real state option genuinely filter real Supabase listings —
 * nothing here is decorative.
 *
 * The 28 states + 8 union territories come from
 * `src/lib/geography/india.ts`, a fixed list independent of
 * `public.listings` — never from `getAvailableStates()`, which derives its
 * options from whatever `state` strings are already in the database
 * (including typos and test values — see the Phase 3H-B report). Advanced
 * filters (deal type, land type, size, budget) remain on `/listings`
 * itself via `FilterSidebar`/`MobileFilterSheet`, unchanged.
 */
export function HomeSearchBar() {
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
        placeholder="Search land, location or keyword..."
        ariaLabel="Search land, location or keyword"
        className="h-9 border-none bg-transparent text-sm shadow-none focus-visible:ring-0"
      />
      <Select name="state" defaultValue={ANY_VALUE}>
        <SelectTrigger
          aria-label="Location"
          className="h-9 w-24 shrink-0 rounded-full border-none bg-muted text-xs sm:w-36 sm:text-sm"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY_VALUE}>All India</SelectItem>
          <SelectSeparator />
          <SelectGroup>
            <SelectLabel>States</SelectLabel>
            {INDIA_STATES.map((state) => (
              <SelectItem key={state} value={state}>
                {state}
              </SelectItem>
            ))}
          </SelectGroup>
          <SelectSeparator />
          <SelectGroup>
            <SelectLabel>Union Territories</SelectLabel>
            {INDIA_UNION_TERRITORIES.map((state) => (
              <SelectItem key={state} value={state}>
                {state}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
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
