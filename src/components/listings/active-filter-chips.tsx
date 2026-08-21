import { X } from "lucide-react";
import Link from "next/link";

import { DEAL_TYPE_LABEL, LAND_TYPE_LABEL } from "@/lib/listings/format";
import type { ListingFilters } from "@/lib/listings/types";

interface Chip {
  paramKeys: string[];
  label: string;
}

function buildChips(filters: ListingFilters): Chip[] {
  const chips: Chip[] = [];
  if (filters.dealType) {
    chips.push({ paramKeys: ["dealType"], label: DEAL_TYPE_LABEL[filters.dealType] });
  }
  if (filters.landType) {
    chips.push({ paramKeys: ["landType"], label: LAND_TYPE_LABEL[filters.landType] });
  }
  if (filters.state) {
    chips.push({ paramKeys: ["state"], label: filters.state });
  }
  if (filters.minSizeAcres !== undefined || filters.maxSizeAcres !== undefined) {
    const min = filters.minSizeAcres ?? "0";
    const max = filters.maxSizeAcres ?? "any";
    chips.push({ paramKeys: ["minSize", "maxSize"], label: `${min}–${max} acres` });
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const min = filters.minPrice !== undefined ? `₹${filters.minPrice.toLocaleString("en-IN")}` : "₹0";
    const max = filters.maxPrice !== undefined ? `₹${filters.maxPrice.toLocaleString("en-IN")}` : "any";
    chips.push({ paramKeys: ["minPrice", "maxPrice"], label: `${min}–${max}` });
  }
  if (filters.waterAvailability) {
    chips.push({ paramKeys: ["water"], label: "Water availability" });
  }
  if (filters.roadAccess) {
    chips.push({ paramKeys: ["road"], label: "Road access" });
  }
  if (filters.electricity) {
    chips.push({ paramKeys: ["electricity"], label: "Electricity" });
  }
  return chips;
}

export function ActiveFilterChips({
  filters,
  searchParams,
}: {
  filters: ListingFilters;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const chips = buildChips(filters);
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(searchParams)) {
          if (chip.paramKeys.includes(key)) continue;
          const singleValue = Array.isArray(value) ? value[0] : value;
          if (singleValue !== undefined) params.set(key, singleValue);
        }
        const query = params.toString();
        return (
          <Link
            key={chip.paramKeys.join("-")}
            href={query ? `/listings?${query}` : "/listings"}
            className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary/80"
          >
            {chip.label}
            <X className="size-3" aria-hidden="true" />
          </Link>
        );
      })}
      <Link
        href="/listings"
        className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        Clear all
      </Link>
    </div>
  );
}
