import type { RawMandiRecord } from "@/lib/market-prices/provider";
import type { AgriculturalMarketPrice } from "@/lib/market-prices/types";

export const MARKET_PRICE_SOURCE_LABEL = "Government of India — data.gov.in (AGMARKNET)";
export const MARKET_PRICE_SOURCE_URL =
  "https://www.data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi";

/**
 * Parses the source's `DD/MM/YYYY` arrival date into a plain `YYYY-MM-DD`
 * string. Returns `null` for anything that doesn't parse as a real
 * calendar date — a record whose date can't be trusted is not displayed
 * with a fabricated one (see `normalizeMandiRecord` below, which drops it
 * entirely rather than guessing).
 */
export function parseArrivalDate(raw: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw.trim());
  if (!match) return null;
  const [, dd, mm, yyyy] = match;
  const day = Number(dd);
  const month = Number(mm);
  const year = Number(yyyy);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(Date.UTC(year, month - 1, day));
  // Rejects e.g. "31/02/2026" — Date normalizes it into March, which would
  // silently shift an invalid date instead of dropping it.
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

/**
 * Maps one raw, already-validated provider record into AgriLand's
 * normalized `AgriculturalMarketPrice`. `commodityLabel` is AgriLand's own
 * display name for the commodity being fetched (from
 * `src/lib/market-prices/commodities.ts`) — passed in rather than derived
 * from `record.commodity`, since the caller already knows which curated
 * commodity this batch belongs to.
 */
export function normalizeMandiRecord(
  record: RawMandiRecord,
  commodityLabel: string,
): AgriculturalMarketPrice | null {
  const priceDate = parseArrivalDate(record.arrivalDate);
  if (!priceDate) return null;

  return {
    commodity: commodityLabel,
    variety: record.variety || null,
    grade: record.grade || null,
    state: record.state,
    district: record.district,
    market: record.market,
    minPrice: record.minPrice,
    maxPrice: record.maxPrice,
    modalPrice: record.modalPrice,
    unit: "quintal",
    priceDate,
    fetchedAt: new Date().toISOString(),
    source: MARKET_PRICE_SOURCE_LABEL,
  };
}
