import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ANY_VALUE } from "@/lib/listings/query-params";

/**
 * Compact homepage search bar (replaces the old `SearchPanel` hero form —
 * see docs/ROADMAP.md / the homepage redesign report). Submits a native GET
 * to `/listings`, reusing the exact same query params `/listings` already
 * parses (`q` → free-text search, `state` → exact-state filter — see
 * `parseListingSearchParams` / `searchPublishedListings`), so "All India"
 * (the `ANY_VALUE` sentinel, omitted from the querystring) and every real
 * state option genuinely filter real Supabase listings — nothing here is
 * decorative. Advanced filters (deal type, land type, size, budget) remain
 * on `/listings` itself via `FilterSidebar`/`MobileFilterSheet`, unchanged.
 *
 * Extensibility (State → District → City): `ListingFilters`/
 * `searchPublishedListings()` already accept a `district` filter — a
 * future cascading district `<Select>` here would only need real,
 * state-scoped district data to populate it. `getAvailableDistricts()` in
 * `src/lib/listings/queries.ts` is NOT that yet — it still reads
 * `MOCK_LISTINGS`, not real listings (unlike `getAvailableStates()`, which
 * was upgraded to merge real data in Phase 2C). That upgrade is a
 * prerequisite for adding District here, not something this change does.
 */
export function HomeSearchBar({ states }: { states: string[] }) {
  return (
    <form
      action="/listings"
      method="get"
      className="flex w-full items-center gap-1.5 rounded-xl bg-card p-1.5 shadow-md ring-1 ring-primary/15"
    >
      <Search
        className="ml-1 size-4 shrink-0 text-muted-foreground sm:size-5"
        aria-hidden="true"
      />
      <Input
        name="q"
        placeholder="Search land, location or keyword..."
        aria-label="Search land, location or keyword"
        className="h-9 flex-1 border-none bg-transparent text-sm shadow-none focus-visible:ring-0"
      />
      <Select name="state" defaultValue={ANY_VALUE}>
        <SelectTrigger
          aria-label="Location"
          className="h-9 w-28 shrink-0 border-none bg-muted text-xs sm:w-40 sm:text-sm"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY_VALUE}>All India</SelectItem>
          {states.map((state) => (
            <SelectItem key={state} value={state}>
              {state}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="submit" size="icon-lg" className="shrink-0 touch-manipulation" aria-label="Search">
        <Search className="size-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
