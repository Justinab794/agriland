import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LAND_TYPE_LABEL } from "@/lib/listings/format";
import { ANY_VALUE } from "@/lib/listings/query-params";
import type { LandType } from "@/lib/listings/types";

const LAND_TYPES: LandType[] = ["agricultural", "farmland", "plantation", "orchard"];

/**
 * Submits a native GET request to /listings — no client JS required for the
 * core search-and-navigate behavior. Base UI's Select renders a hidden
 * input for each field so it participates in the form submission.
 */
export function SearchPanel({ states }: { states: string[] }) {
  return (
    <form
      action="/listings"
      method="get"
      className="w-full rounded-2xl bg-card p-4 shadow-xl ring-1 ring-foreground/10 sm:p-5"
    >
      <div className="grid gap-3 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end lg:gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="search-dealType">Looking for</Label>
          <Select name="dealType" defaultValue="sale">
            <SelectTrigger id="search-dealType" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sale">Buy</SelectItem>
              <SelectItem value="rent">Rent</SelectItem>
              <SelectItem value="lease">Lease</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="search-state">Location</Label>
          <Select name="state" defaultValue={ANY_VALUE}>
            <SelectTrigger id="search-state" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY_VALUE}>Any state</SelectItem>
              {states.map((state) => (
                <SelectItem key={state} value={state}>
                  {state}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="search-landType">Land type</Label>
          <Select name="landType" defaultValue={ANY_VALUE}>
            <SelectTrigger id="search-landType" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY_VALUE}>Any type</SelectItem>
              {LAND_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {LAND_TYPE_LABEL[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button type="submit" size="lg" className="w-full gap-1.5 touch-manipulation lg:w-auto">
          <Search className="size-4" aria-hidden="true" />
          Search
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border/70 pt-4 sm:grid-cols-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="search-minSize" className="text-xs text-muted-foreground">
            Min size (acres)
          </Label>
          <Input id="search-minSize" name="minSize" type="number" min={0} inputMode="numeric" placeholder="Any" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="search-maxSize" className="text-xs text-muted-foreground">
            Max size (acres)
          </Label>
          <Input id="search-maxSize" name="maxSize" type="number" min={0} inputMode="numeric" placeholder="Any" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="search-minPrice" className="text-xs text-muted-foreground">
            Min budget (₹)
          </Label>
          <Input id="search-minPrice" name="minPrice" type="number" min={0} inputMode="numeric" placeholder="Any" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="search-maxPrice" className="text-xs text-muted-foreground">
            Max budget (₹)
          </Label>
          <Input id="search-maxPrice" name="maxPrice" type="number" min={0} inputMode="numeric" placeholder="Any" />
        </div>
      </div>
    </form>
  );
}
