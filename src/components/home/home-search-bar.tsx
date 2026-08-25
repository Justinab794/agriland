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
 * Homepage search bar (Phase 3H-A, refined in 3H-A cleanup). Submits a
 * native GET to `/listings`, reusing the exact same query params
 * `/listings` already parses (`q` → free-text search, `state` → exact-state
 * filter — see `parseListingSearchParams` / `searchPublishedListings`), so
 * "All India" (the `ANY_VALUE` sentinel, omitted from the querystring) and
 * every real state option genuinely filter real Supabase listings —
 * nothing here is decorative. Advanced filters (deal type, land type,
 * size, budget) remain on `/listings` itself via
 * `FilterSidebar`/`MobileFilterSheet`, unchanged.
 *
 * This select is also the placeholder for the richer location picker
 * planned for a later batch (State → District → locality) — until then it
 * stays exactly what it already was: a plain, working state filter.
 */
export function HomeSearchBar({ states }: { states: string[] }) {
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
      <Input
        name="q"
        placeholder="Search land, location or keyword..."
        aria-label="Search land, location or keyword"
        className="h-9 flex-1 border-none bg-transparent text-sm shadow-none focus-visible:ring-0"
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
          {states.map((state) => (
            <SelectItem key={state} value={state}>
              {state}
            </SelectItem>
          ))}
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
