import type {
  DealType,
  DocumentStatus,
  LandType,
  Listing,
  ListingLocation,
  ListingRecord,
  PriceUnit,
  Terrain,
  WaterSource,
} from "@/lib/listings/types";

export const DEAL_TYPE_LABEL: Record<DealType, string> = {
  sale: "Sale",
  rent: "Rent",
  lease: "Lease",
};

export const LAND_TYPE_LABEL: Record<LandType, string> = {
  agricultural: "Agricultural Land",
  farmland: "Farm Land",
  plantation: "Plantation",
  orchard: "Orchard",
};

export const WATER_SOURCE_LABEL: Record<WaterSource, string> = {
  none: "None",
  borewell: "Borewell",
  open_well: "Open well",
  canal_river: "Canal / River",
  rain_fed: "Rain-fed",
  other: "Other",
};

export const TERRAIN_LABEL: Record<Terrain, string> = {
  flat: "Flat",
  sloped: "Sloped",
  undulating: "Undulating",
  hilly: "Hilly",
  other: "Other",
};

export const DOCUMENT_STATUS_LABEL: Record<DocumentStatus, string> = {
  patta_rtc: "Patta / RTC",
  sale_deed: "Sale deed",
  other: "Other",
  not_specified: "Not specified",
};

function trimTrailingZero(value: number): string {
  return value % 1 === 0 ? value.toString() : value.toFixed(1);
}

/** Formats an INR amount using Indian numbering conventions (Lakh/Crore). */
export function formatInrCompact(amount: number): string {
  if (amount >= 10_000_000) {
    return `₹${trimTrailingZero(amount / 10_000_000)} Cr`;
  }
  if (amount >= 100_000) {
    return `₹${trimTrailingZero(amount / 100_000)} Lakh`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatPrice(listing: Pick<Listing, "price" | "dealType">): string {
  const amount = formatInrCompact(listing.price);
  return listing.dealType === "sale" ? amount : `${amount} / year`;
}

export function formatSize(sizeAcres: number): string {
  return `${sizeAcres} Acre${sizeAcres === 1 ? "" : "s"}`;
}

export function formatLocationShort(location: ListingLocation): string {
  return `${location.district}, ${location.state}`;
}

export function formatLocationFull(location: ListingLocation): string {
  return [location.village, location.district, location.state]
    .filter(Boolean)
    .join(", ");
}

// ---------------------------------------------------------------------------
// Real `ListingRecord` formatting (Phase 2B)
//
// `formatSize` above already works for a record's `acreage` (both are a raw
// `number`) — no wrapper needed. Price and location need one each, since a
// record carries an explicit `priceUnit` and a differently-shaped location
// (state/district/village/locality as flat fields, not a nested object).
// ---------------------------------------------------------------------------

export const PRICE_UNIT_LABEL: Record<PriceUnit, string> = {
  total: "Total price",
  per_year: "Per year",
  per_month: "Per month",
  per_acre: "Per acre",
};

const PRICE_UNIT_SUFFIX: Record<PriceUnit, string> = {
  total: "",
  per_year: " / year",
  per_month: " / month",
  per_acre: " / acre",
};

export function formatPriceRecord(record: Pick<ListingRecord, "price" | "priceUnit">): string {
  return `${formatInrCompact(record.price)}${PRICE_UNIT_SUFFIX[record.priceUnit]}`;
}

export function formatLocationRecord(
  record: Pick<ListingRecord, "state" | "district" | "village" | "locality">,
): string {
  return [record.locality, record.village, record.district, record.state]
    .filter(Boolean)
    .join(", ");
}

/** Absolute "listed on" date for the property detail page, e.g. "24 Aug 2026". */
export function formatPostedDate(createdAt: string): string {
  return new Date(createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
