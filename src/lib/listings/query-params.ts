import type {
  DealType,
  LandType,
  ListingFilters,
  SortOption,
} from "@/lib/listings/types";

/** Sentinel value for an "Any" select option — a real value the Select primitive needs. */
export const ANY_VALUE = "any";

const DEAL_TYPES: DealType[] = ["sale", "rent", "lease"];
const LAND_TYPES: LandType[] = ["agricultural", "farmland", "plantation", "orchard"];
const SORT_OPTIONS: SortOption[] = ["relevance", "newest", "price-asc", "price-desc"];

export type ListingSearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function toNonNegativeNumber(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

/** Single source of truth for reading `/listings` query params, shared by the page and the "active filters" UI. */
export function parseListingSearchParams(searchParams: ListingSearchParams): {
  filters: ListingFilters;
  sort: SortOption;
} {
  const dealType = first(searchParams.dealType);
  const landType = first(searchParams.landType);
  const state = first(searchParams.state);
  const district = first(searchParams.district);
  const sortRaw = first(searchParams.sort);

  const filters: ListingFilters = {
    dealType: DEAL_TYPES.includes(dealType as DealType) ? (dealType as DealType) : undefined,
    landType: LAND_TYPES.includes(landType as LandType) ? (landType as LandType) : undefined,
    state: state && state !== ANY_VALUE ? state : undefined,
    district: district && district !== ANY_VALUE ? district : undefined,
    minSizeAcres: toNonNegativeNumber(first(searchParams.minSize)),
    maxSizeAcres: toNonNegativeNumber(first(searchParams.maxSize)),
    minPrice: toNonNegativeNumber(first(searchParams.minPrice)),
    maxPrice: toNonNegativeNumber(first(searchParams.maxPrice)),
    waterAvailability: first(searchParams.water) === "1" ? true : undefined,
    roadAccess: first(searchParams.road) === "1" ? true : undefined,
    electricity: first(searchParams.electricity) === "1" ? true : undefined,
    query: first(searchParams.q) || undefined,
  };

  const sort: SortOption = SORT_OPTIONS.includes(sortRaw as SortOption)
    ? (sortRaw as SortOption)
    : "relevance";

  return { filters, sort };
}
