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

/**
 * Full, unabbreviated INR amount with proper Indian comma grouping — e.g.
 * 8500000 -> "₹8,50,000", 12000000 -> "₹1,20,00,000". No Lakh/Crore
 * abbreviation, unlike `formatInrCompact` above. Added specifically for
 * the `/listings` marketplace card price display (visual polish batch);
 * every other price display in the app (homepage, property detail,
 * messages, My Listings, Saved Listings) still uses the existing compact
 * formatter and is untouched by this addition.
 *
 * `Math.round` only guards against a stray fractional value producing a
 * malformed digit-grouped string — real listing prices are whole-rupee
 * amounts in practice, and this never touches the actual stored `price`,
 * only how it's displayed here.
 */
export function formatInrFull(amount: number): string {
  const rounded = Math.max(0, Math.round(amount));
  const digits = String(rounded);
  if (digits.length <= 3) return `₹${digits}`;

  const lastThree = digits.slice(-3);
  let rest = digits.slice(0, -3);
  const groups: string[] = [];
  while (rest.length > 0) {
    const start = Math.max(0, rest.length - 2);
    groups.unshift(rest.slice(start));
    rest = rest.slice(0, start);
  }
  return `₹${groups.join(",")},${lastThree}`;
}

/** Full, unabbreviated counterpart to `formatPrice` — see `formatInrFull`. */
export function formatPriceFull(listing: Pick<Listing, "price" | "dealType">): string {
  const amount = formatInrFull(listing.price);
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

/** Full, unabbreviated counterpart to `formatPriceRecord` — see `formatInrFull`. */
export function formatPriceRecordFull(record: Pick<ListingRecord, "price" | "priceUnit">): string {
  return `${formatInrFull(record.price)}${PRICE_UNIT_SUFFIX[record.priceUnit]}`;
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
