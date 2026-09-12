import "server-only";

import { MARKET_COMMODITIES } from "@/lib/market-prices/commodities";
import { normalizeMandiRecord } from "@/lib/market-prices/normalize";
import { getConfiguredMarketPriceProvider } from "@/lib/market-prices/provider";
import type { AgriculturalMarketPrice, MarketPriceFeedResult } from "@/lib/market-prices/types";

/**
 * Safety ceiling on how many records `fetchByCommodity` will page through
 * for one commodity — not a single request's `limit`. Every one of this
 * feature's 13 curated commodities has a verified live total between 9 and
 * 577 (see `src/lib/market-prices/commodities.ts`'s own doc comment), so
 * 1000 comfortably covers each commodity's *complete* current record set
 * with headroom, while still bounding worst-case pagination if a future
 * commodity's total turns out to be far larger than anything seen so far.
 */
const MAX_RECORDS_PER_COMMODITY = 1000;

/**
 * How many commodities' fetches (each itself a sequential chain of
 * paginated requests) are allowed in flight at once. Second audit finding:
 * launching all 13 commodities fully concurrently means up to 13
 * simultaneous first-page requests hit the upstream API at t=0, which is
 * exactly the kind of burst a rate limiter is likely to react to — this
 * does not add or remove a single request, it only paces the same fixed
 * set of requests to reduce the peak burst against a shared government
 * API. 4 keeps a full refresh reasonably fast (a 30-minute cache window
 * comfortably absorbs a few extra seconds of sequencing) while cutting the
 * worst-case simultaneous request count from 13 to 4.
 */
const COMMODITY_FETCH_CONCURRENCY = 4;

/**
 * Runs `fn` over `items` with at most `limit` calls in flight at once,
 * settling every call independently (mirrors `Promise.allSettled`'s
 * per-item success/failure shape) — a small, dependency-free worker-pool
 * instead of pulling in a library for one call site.
 */
async function mapWithConcurrencyLimit<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let nextIndex = 0;

  async function worker(): Promise<void> {
    for (;;) {
      const index = nextIndex++;
      if (index >= items.length) return;
      try {
        results[index] = { status: "fulfilled", value: await fn(items[index]!) };
      } catch (reason) {
        results[index] = { status: "rejected", reason };
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/**
 * The "AgriLand market-prices service" the UI actually calls — mirrors
 * `getNewsFeed()` (`src/lib/news/service.ts`) exactly: resolves the
 * configured provider, fetches, normalizes, and never throws. A missing
 * API key or a total upstream failure both resolve to a typed,
 * non-crashing result; a partial failure (some commodities fetched, others
 * didn't) still returns `"ok"` with whatever succeeded, since one crop's
 * upstream hiccup shouldn't blank out the other twelve.
 *
 * Design note on request shape: this fetches once per curated commodity,
 * up to `COMMODITY_FETCH_CONCURRENCY` at a time rather than all 13 at once
 * (see `mapWithConcurrencyLimit` above — a second-audit fix for exactly the
 * kind of simultaneous-burst load a shared government API's rate limiter
 * is likely to react to), and each commodity's own fetch pages internally
 * until it has the *complete* current record set for that commodity (see
 * `src/lib/market-prices/providers/data-gov-mandi.ts`'s "Data-correctness
 * audit" comment for why: the API documents no sort order, so a single
 * partial page could not be trusted to contain the true latest date).
 * Every page is its own URL, independently cached by Next.js's Data Cache
 * for 30 minutes (`next.revalidate` in the adapter) — this is not a single
 * "give me everything" call because the only server-side filter verified
 * to work against the live API is `filters[commodity]`, one commodity at a
 * time. Both the homepage section and `/market-prices` share this same
 * fetch, so a real user's page view never triggers any additional upstream
 * requests within the cache window, regardless of how many commodities or
 * filters they view afterward.
 *
 * Correctness guarantee (second audit): a commodity whose pagination didn't
 * reach full coverage (`complete: false` — typically a later page hitting a
 * 429) is dropped from the result entirely, not included as a partial
 * fragment. A partial fragment's own max `arrival_date` cannot be trusted
 * as "the latest available price" — the true latest-dated records could be
 * sitting in whichever pages weren't reached — so this prefers showing that
 * one commodity as temporarily unavailable over risking a silently-wrong
 * "latest price" for it. Every other, fully-fetched commodity is
 * unaffected.
 */
export async function getMarketPrices(): Promise<MarketPriceFeedResult> {
  const provider = getConfiguredMarketPriceProvider();
  if (!provider) {
    return { status: "unconfigured" };
  }

  const results = await mapWithConcurrencyLimit(
    MARKET_COMMODITIES,
    COMMODITY_FETCH_CONCURRENCY,
    async (commodity) => {
      const { records: rawRecords, complete } = await provider.fetchByCommodity(
        commodity.sourceValue,
        MAX_RECORDS_PER_COMMODITY,
      );
      if (!complete) {
        // Real records, but only a fragment — see this function's own doc
        // comment on why a partial fetch is never used to compute "the
        // latest price" for a commodity. Logged, not silently dropped.
        console.error(
          `getMarketPrices: "${commodity.label}" pagination was incomplete (${rawRecords.length} records) — excluding it from this refresh rather than risking a stale "latest price"`,
        );
        return [];
      }
      return rawRecords
        .map((record) => normalizeMandiRecord(record, commodity.label))
        .filter((price): price is AgriculturalMarketPrice => price !== null);
    },
  );

  const prices: AgriculturalMarketPrice[] = [];
  let anySucceeded = false;
  for (const result of results) {
    if (result.status === "fulfilled") {
      anySucceeded = true;
      prices.push(...result.value);
    } else {
      console.error("getMarketPrices: a commodity fetch failed", result.reason);
    }
  }

  // Every commodity failed (e.g. the upstream API itself is down, or the
  // key is invalid) — this is the one case that resolves to "error" rather
  // than "ok" with an empty array, so the UI can show a real "temporarily
  // unavailable" message instead of silently rendering nothing.
  if (!anySucceeded) {
    return { status: "error" };
  }

  return { status: "ok", prices };
}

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
