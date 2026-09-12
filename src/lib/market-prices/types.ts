// ---------------------------------------------------------------------------
// Normalized internal market-price model — the UI and the market-prices
// service only ever consume this shape, never a raw provider response.
// Mirrors src/lib/news/types.ts's own structure: swapping/adding a provider
// later means writing one new adapter (see src/lib/market-prices/provider.ts)
// that maps its own response into this type; no UI component or page needs
// to change.
//
// Every field here is something the source (data.gov.in's "Current Daily
// Price of Various Commodities from Various Markets (Mandi)" resource,
// resource id 9ef84268-d588-465a-a308-a864a43d0070) actually returns, with
// one deliberate exception: `unit`. The API response itself carries no unit
// field — "per quintal" is AGMARKNET's fixed, universally documented pricing
// convention for this dataset (confirmed against the dataset's own
// description and every independent AGMARKNET-based site during Phase 1
// research), not a value read from any record.
// ---------------------------------------------------------------------------

export interface AgriculturalMarketPrice {
  /** AgriLand's own display name (e.g. "Chana"), from src/lib/market-prices/commodities.ts — not necessarily identical to the source's own commodity string (e.g. "Bengal Gram(Gram)(Whole)"). */
  commodity: string;
  /** The source's own `variety` field. Null only if the source returned an empty string. */
  variety: string | null;
  /** The source's own `grade` field (e.g. "FAQ", "Grade A"). Null only if the source returned an empty string. */
  grade: string | null;
  state: string;
  district: string;
  market: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  /** Always "quintal" — see this file's own top comment for why this is fixed, not sourced from the API response. */
  unit: string;
  /** Plain `YYYY-MM-DD`, parsed from the source's `Arrival_Date` (`DD/MM/YYYY`) — the source has no time-of-day granularity, so this is never rendered as if it were a timestamp. */
  priceDate: string;
  /** When AgriLand's own server fetched this record — never confused with `priceDate`, which is the mandi's own reporting date and is often not "today" for every record. */
  fetchedAt: string;
  /** Fixed attribution string — see src/lib/market-prices/service.ts. */
  source: string;
}

/**
 * What `getMarketPrices()` (see `src/lib/market-prices/service.ts`) always
 * returns — mirrors `NewsFeedResult`'s discriminated union so a missing API
 * key or an upstream failure can never surface as a raw error/crash to the
 * homepage or `/market-prices`.
 */
export type MarketPriceFeedResult =
  | { status: "ok"; prices: AgriculturalMarketPrice[] }
  | { status: "unconfigured" }
  | { status: "error" };

export interface MarketPriceFilters {
  /** One of `MARKET_COMMODITIES`' `id`s — never raw user text passed straight to the upstream API. */
  commodityId?: string;
  state?: string;
  district?: string;
  /** Free-text match against commodity/market/variety, applied client-side over the already-fetched, cached dataset. */
  search?: string;
}
