import { HOMEPAGE_COMMODITY_IDS, isValidMarketCommodityId } from "@/lib/market-prices/commodities";

/** Single source of truth for reading `/market-prices` query params — mirrors `parseNewsSearchParams` in `src/lib/news/query-params.ts`. */

export type MarketPricePageSearchParams = Record<string, string | string[] | undefined>;

export interface ParsedMarketPriceSearchParams {
  commodityId: string;
  state?: string;
  district?: string;
  grade?: string;
  query?: string;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Defaults to the first homepage-featured commodity (Wheat) — an unrecognized `?commodity=` value falls back the same way, rather than erroring, since the commodity is always resolved against the real curated list before it's ever used to fetch. */
export function parseMarketPriceSearchParams(
  searchParams: MarketPricePageSearchParams,
): ParsedMarketPriceSearchParams {
  const rawCommodity = first(searchParams.commodity);
  return {
    commodityId: rawCommodity && isValidMarketCommodityId(rawCommodity) ? rawCommodity : HOMEPAGE_COMMODITY_IDS[0]!,
    state: first(searchParams.state)?.trim() || undefined,
    district: first(searchParams.district)?.trim() || undefined,
    grade: first(searchParams.grade)?.trim() || undefined,
    query: first(searchParams.q)?.trim() || undefined,
  };
}
