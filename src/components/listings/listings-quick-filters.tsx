"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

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
import { LAND_TYPE_LABEL } from "@/lib/listings/format";
import { ANY_VALUE } from "@/lib/listings/query-params";
import type { LandType } from "@/lib/listings/types";

const LAND_TYPES: LandType[] = ["agricultural", "farmland", "plantation", "orchard"];

/**
 * Same "read the current URL, replace exactly one param, preserve every
 * other one" approach `SortSelect` already uses for `sort` — applied here
 * to `state`/`landType` instead. Not a second filtering mechanism: these
 * are the exact same `ListingFilters` fields the full `FilterFields` sheet
 * already edits; this is just a faster, always-visible shortcut for the
 * two most common filters (visual redesign batch's compact controls row).
 * Reading from `useSearchParams()` rather than a form also means this
 * preserves every existing param verbatim, including `district` — which
 * `FilterFields`' own form has never carried forward on submit (a
 * pre-existing, unrelated quirk, left exactly as it was).
 */
function useUpdateSearchParam() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return function updateParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === ANY_VALUE) {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };
}

/**
 * Quick state filter for the `/listings` controls row. Options come from
 * the canonical `src/lib/geography/india.ts` list (Phase 3H-B) — never
 * from listing-derived text — exactly like `FilterFields`' own state
 * select.
 */
export function StateQuickFilter({ state }: { state: string | undefined }) {
  const updateParam = useUpdateSearchParam();

  return (
    <Select
      value={state ?? ANY_VALUE}
      onValueChange={(value: string | null) => updateParam("state", value)}
    >
      <SelectTrigger size="sm" className="w-auto min-w-[8.5rem]" aria-label="Filter by state">
        <SelectValue placeholder="All States" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ANY_VALUE}>All States</SelectItem>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>States</SelectLabel>
          {INDIA_STATES.map((stateName) => (
            <SelectItem key={stateName} value={stateName}>
              {stateName}
            </SelectItem>
          ))}
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>Union Territories</SelectLabel>
          {INDIA_UNION_TERRITORIES.map((stateName) => (
            <SelectItem key={stateName} value={stateName}>
              {stateName}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

/** Quick land-type filter for the `/listings` controls row — same options as `FilterFields`' own land-type select. */
export function LandTypeQuickFilter({ landType }: { landType: LandType | undefined }) {
  const updateParam = useUpdateSearchParam();

  return (
    <Select
      value={landType ?? ANY_VALUE}
      onValueChange={(value: string | null) => updateParam("landType", value)}
    >
      <SelectTrigger size="sm" className="w-auto min-w-[8.5rem]" aria-label="Filter by land type">
        <SelectValue placeholder="All Types" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ANY_VALUE}>All Types</SelectItem>
        {LAND_TYPES.map((type) => (
          <SelectItem key={type} value={type}>
            {LAND_TYPE_LABEL[type]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
