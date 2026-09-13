import { MapPin, Search } from "lucide-react";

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
 * Homepage search bar. Visual redesign: a larger, higher-contrast white
 * pill meant to read as the hero's own centerpiece (sitting on real photo
 * background, see `HeroSection`) rather than a standard header search box.
 * Every behavior is byte-for-byte unchanged from before this redesign:
 * still a native GET to `/listings`, still the same `q`/`state` params
 * `parseListingSearchParams`/`searchPublishedListings` already parse, still
 * the same real 28-state/8-union-territory list from
 * `src/lib/geography/india.ts` (never `getAvailableStates()` — see that
 * function's own doc comment on why), still `SearchInput`'s real
 * suggestion dropdown.
 *
 * Corrective pass: the location trigger previously rendered as bare
 * "any" — Base UI's `Select.Value` has no built-in registry of each
 * `SelectItem`'s rendered label to fall back on (that only works when an
 * explicit `items` map is passed to `Select.Root`), so with no `items`
 * prop it just stringified the raw form value (`ANY_VALUE`, i.e. "any")
 * instead of showing "All India". A first fix attempt used a label-
 * mapping render function directly on `SelectValue`'s children — that
 * broke at runtime ("Functions are not valid as a child of Client
 * Components") because this file is a Server Component and a function
 * can't cross the server/client serialization boundary as a prop, even
 * as JSX children. Fixed properly instead by passing a plain, fully
 * serializable `items` record straight to `Select` — Base UI resolves
 * `SelectValue`'s label from it natively, no function needed. A small
 * location pin now sits in front of it, and the trigger has a fixed
 * min-width so "All India" can never be squeezed out by the input
 * growing.
 */
const LOCATION_ITEMS: Record<string, string> = {
  [ANY_VALUE]: "All India",
  ...Object.fromEntries(INDIA_STATES.map((state) => [state, state])),
  ...Object.fromEntries(INDIA_UNION_TERRITORIES.map((state) => [state, state])),
};

export function HomeSearchBar() {
  return (
    <form
      action="/listings"
      method="get"
      className="flex w-full items-center gap-1 rounded-full bg-white p-1.5 shadow-lg shadow-black/10 ring-1 ring-black/5 sm:gap-2 sm:p-2"
    >
      <Search
        className="ml-2.5 size-4 shrink-0 text-muted-foreground sm:ml-3 sm:size-5"
        aria-hidden="true"
      />
      <SearchInput
        name="q"
        placeholder="Search land, location or keywords"
        ariaLabel="Search land, location or keywords"
        className="h-10 min-w-0 border-none bg-transparent text-sm text-foreground shadow-none focus-visible:ring-0 sm:h-11 sm:text-base"
      />
      <Select name="state" items={LOCATION_ITEMS} defaultValue={ANY_VALUE}>
        <SelectTrigger
          aria-label="Location"
          className="h-10 w-[7.25rem] shrink-0 rounded-full border-none bg-muted text-xs sm:h-11 sm:w-[9.5rem] sm:text-sm"
        >
          <MapPin className="size-3.5 shrink-0 text-muted-foreground sm:size-4" aria-hidden="true" />
          <SelectValue className="truncate" />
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
        className="size-10 shrink-0 touch-manipulation rounded-full sm:size-11"
        aria-label="Search"
      >
        <Search className="size-4 sm:size-5" aria-hidden="true" />
      </Button>
    </form>
  );
}
