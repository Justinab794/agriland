import { MARKET_COMMODITIES } from "@/lib/market-prices/commodities";
import type { AgriculturalMarketPrice } from "@/lib/market-prices/types";

/**
 * Pure, secret-free helpers over an already-fetched `AgriculturalMarketPrice[]`
 * — deliberately kept out of `src/lib/market-prices/service.ts` (which is
 * `"server-only"`-guarded because it calls the upstream provider) so that
 * client components like `MarketPriceExplorer` can import them directly
 * without pulling a server-only module into the client bundle. None of
 * these ever fetch, cache, or touch `AGMARKNET_API_KEY` — they only ever
 * compute over data the caller already has.
 */

/**
 * One representative record per commodity for the compact homepage
 * section — the record with the most recent `priceDate` for that
 * commodity (ties broken by whichever the provider returned first). Never
 * pinned to a specific state/market; whichever real market last reported
 * that commodity's price is what's shown.
 */
export function pickRepresentativePrices(prices: AgriculturalMarketPrice[]): AgriculturalMarketPrice[] {
  const latestByCommodity = new Map<string, AgriculturalMarketPrice>();
  for (const price of prices) {
    const current = latestByCommodity.get(price.commodity);
    if (!current || price.priceDate > current.priceDate) {
      latestByCommodity.set(price.commodity, price);
    }
  }
  // Preserve MARKET_COMMODITIES' curated order rather than Map insertion
  // order, so the homepage rail always lists commodities the same way.
  return MARKET_COMMODITIES.map((commodity) => latestByCommodity.get(commodity.label)).filter(
    (price): price is AgriculturalMarketPrice => price !== undefined,
  );
}

/** The most recent `priceDate` across a set of prices — used to decide "Updated today" vs. "Latest available: …" (see the homepage section and `/market-prices`). */
export function getLatestPriceDate(prices: AgriculturalMarketPrice[]): string | null {
  if (prices.length === 0) return null;
  return prices.reduce((latest, price) => (price.priceDate > latest ? price.priceDate : latest), prices[0]!.priceDate);
}

export interface CommodityPriceStats {
  /** Lowest modal price among the given records — never the raw `minPrice` field, which is one mandi's own low, not "lowest modal across mandis." */
  lowModal: number;
  /** Arithmetic mean of `modalPrice` across the given records. */
  averageModal: number;
  /** Highest modal price among the given records. */
  highModal: number;
  /** How many real mandi records this was computed from — shown alongside the stats so it's never mistaken for a single authoritative figure. */
  recordCount: number;
}

/**
 * Low/Average/High modal price for one commodity, computed entirely from
 * real records passed in (never fetched or fabricated here) — this is the
 * "selected commodity" summary for `/market-prices`'s dashboard header.
 * Returns `null` if there are no records for that commodity, so the caller
 * never has to render a stats block built from an empty set.
 */
export function getCommodityStats(
  prices: AgriculturalMarketPrice[],
  commodity: string,
): CommodityPriceStats | null {
  const records = prices.filter((price) => price.commodity === commodity);
  if (records.length === 0) return null;

  const modalPrices = records.map((price) => price.modalPrice);
  const sum = modalPrices.reduce((total, value) => total + value, 0);

  return {
    lowModal: Math.min(...modalPrices),
    averageModal: sum / modalPrices.length,
    highModal: Math.max(...modalPrices),
    recordCount: records.length,
  };
}
