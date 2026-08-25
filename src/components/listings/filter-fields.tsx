import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import type { LandType, ListingFilters } from "@/lib/listings/types";

const LAND_TYPES: LandType[] = ["agricultural", "farmland", "plantation", "orchard"];

/**
 * Pure filter form fields, shared by the desktop sidebar and the mobile
 * bottom sheet. Native `name`/`defaultValue`/`defaultChecked` only — no
 * client state of its own, so it works inside either a plain `<form>` or a
 * Sheet's `<form>` without needing to be a Client Component itself.
 *
 * State options come from the canonical `src/lib/geography/india.ts` list
 * (Phase 3H-B) — never from listing-derived data, which is how "Karanataka"
 * and "sdfsdf" became selectable before.
 */
export function FilterFields({ filters }: { filters: ListingFilters }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="filter-dealType">Listing type</Label>
        <Select name="dealType" defaultValue={filters.dealType ?? ANY_VALUE}>
          <SelectTrigger id="filter-dealType" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY_VALUE}>Any</SelectItem>
            <SelectItem value="sale">Sale</SelectItem>
            <SelectItem value="rent">Rent</SelectItem>
            <SelectItem value="lease">Lease</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="filter-landType">Land type</Label>
        <Select name="landType" defaultValue={filters.landType ?? ANY_VALUE}>
          <SelectTrigger id="filter-landType" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY_VALUE}>Any</SelectItem>
            {LAND_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {LAND_TYPE_LABEL[type]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="filter-state">State</Label>
        <Select name="state" defaultValue={filters.state ?? ANY_VALUE}>
          <SelectTrigger id="filter-state" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY_VALUE}>Any state</SelectItem>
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
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Land size (acres)</Label>
        <div className="flex items-center gap-2">
          <Input
            name="minSize"
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Min"
            defaultValue={filters.minSizeAcres ?? ""}
            aria-label="Minimum size"
          />
          <span className="text-muted-foreground">–</span>
          <Input
            name="maxSize"
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Max"
            defaultValue={filters.maxSizeAcres ?? ""}
            aria-label="Maximum size"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Budget (₹)</Label>
        <div className="flex items-center gap-2">
          <Input
            name="minPrice"
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Min"
            defaultValue={filters.minPrice ?? ""}
            aria-label="Minimum budget"
          />
          <span className="text-muted-foreground">–</span>
          <Input
            name="maxPrice"
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Max"
            defaultValue={filters.maxPrice ?? ""}
            aria-label="Maximum budget"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <Label className="text-sm">Land features</Label>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <Checkbox name="water" value="1" defaultChecked={filters.waterAvailability === true} />
          Water availability
        </label>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <Checkbox name="road" value="1" defaultChecked={filters.roadAccess === true} />
          Road access
        </label>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <Checkbox name="electricity" value="1" defaultChecked={filters.electricity === true} />
          Electricity
        </label>
      </div>
    </div>
  );
}
