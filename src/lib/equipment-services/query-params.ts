import type { EquipmentServiceListingType } from "@/lib/equipment-services/types";

/** Single source of truth for reading `/equipment-services` query params — mirrors `parseProductSearchParams` in `src/lib/products/query-params.ts`. */

export type EquipmentServicePageSearchParams = Record<string, string | string[] | undefined>;

export interface ParsedEquipmentServiceSearchParams {
  listingType?: EquipmentServiceListingType;
  /** An `equipment_service_categories.slug`, not validated here — the page resolves it against the real active category list for the selected type and silently ignores an unknown slug rather than erroring. */
  categorySlug?: string;
  query?: string;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseEquipmentServiceSearchParams(
  searchParams: EquipmentServicePageSearchParams,
): ParsedEquipmentServiceSearchParams {
  const rawType = first(searchParams.type);
  return {
    listingType: rawType === "equipment" || rawType === "service" ? rawType : undefined,
    categorySlug: first(searchParams.category),
    query: first(searchParams.q)?.trim() || undefined,
  };
}
