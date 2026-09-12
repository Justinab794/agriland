import "server-only";

import { createDataGovMandiAdapter } from "@/lib/market-prices/providers/data-gov-mandi";

/**
 * The one contract every market-price provider adapter implements — mirrors
 * `NewsProviderAdapter` (`src/lib/news/provider.ts`). The UI and
 * `src/lib/market-prices/service.ts` only ever talk to this interface,
 * never a specific provider's request/response shape. Adding a second
 * legitimate source later means writing one new adapter and a branch in
 * `getConfiguredMarketPriceProvider()` below.
 */
export interface RawMandiRecord {
  state: string;
  district: string;
  market: string;
  /** The source's own raw commodity string (e.g. "Bengal Gram(Gram)(Whole)"), not AgriLand's display label. */
  commodity: string;
  variety: string;
  /** The source's own `Grade` field (e.g. "FAQ"). Empty string if the source returned none. */
  grade: string;
  /** `DD/MM/YYYY`, exactly as the source returns it. */
  arrivalDate: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
}

export interface CommodityFetchResult {
  records: RawMandiRecord[];
  /**
   * True only if every record the API currently reports for this commodity
   * was actually retrieved (i.e. pagination reached the provider's own
   * `total`, not just its own safety ceiling or a failed page). This is the
   * one signal that makes "pick the max `arrival_date`" trustworthy — see
   * `src/lib/market-prices/service.ts`'s post-launch data-correctness audit
   * comment. A `false` here means the caller got a real but *partial*
   * fragment (typically a later page 429ing mid-pagination); that fragment
   * must never be used to compute "the latest available price," since the
   * true latest-dated records could easily be sitting in the pages that
   * weren't reached.
   */
  complete: boolean;
}

export interface MarketPriceProviderAdapter {
  readonly name: string;
  /**
   * Fetches current records for one source commodity value. One call per
   * commodity, not per market/state — this is the only filter dimension
   * verified to work server-side against the live API (see Phase 1
   * research); state/district/market filtering happens afterward, in
   * `src/lib/market-prices/service.ts`, over the already-fetched set.
   */
  fetchByCommodity(sourceValue: string, maxRecords: number): Promise<CommodityFetchResult>;
}

/**
 * Resolves the configured provider from a server-only environment variable
 * — `AGMARKNET_API_KEY`. Returns `null` — never throws — when unset, so
 * `getMarketPrices()` can render a graceful "not configured" state instead
 * of crashing the homepage or `/market-prices`. Never exposed to the
 * browser (no `NEXT_PUBLIC_` prefix, `"server-only"` guard here and in the
 * adapter).
 */
export function getConfiguredMarketPriceProvider(): MarketPriceProviderAdapter | null {
  const apiKey = process.env.AGMARKNET_API_KEY;
  if (!apiKey) return null;

  return createDataGovMandiAdapter({ apiKey });
}
