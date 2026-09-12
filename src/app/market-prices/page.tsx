import type { Metadata } from "next";

import { Container } from "@/components/layout/container";
import { LiveStatusPill } from "@/components/market-prices/live-status-pill";
import { MarketPriceAttribution } from "@/components/market-prices/market-price-attribution";
import { MarketPriceExplorer } from "@/components/market-prices/market-price-explorer";
import { formatMandiDate, todayIsoDate } from "@/lib/market-prices/format";
import { parseMarketPriceSearchParams } from "@/lib/market-prices/query-params";
import { getLatestPriceDate } from "@/lib/market-prices/selectors";
import { getMarketPrices } from "@/lib/market-prices/service";

export const metadata: Metadata = {
  title: "Market Prices",
};

/**
 * `/market-prices` — the full Agricultural Market Rates explorer, linked
 * from the homepage's "View all market rates →". Real, provider-backed
 * data only (`getMarketPrices()`, `src/lib/market-prices/service.ts`).
 *
 * Commodity-expansion audit: this now fetches exactly one commodity —
 * whichever `?commodity=` names (see `parseMarketPriceSearchParams`),
 * defaulting to Wheat — rather than the entire curated catalogue. Once
 * that catalogue grew to ~50 commodities, always fetching all of them on
 * every page view would mean up to 50 upstream requests per visit instead
 * of the one this view actually needs; picking a different commodity in
 * `MarketPriceExplorer`'s selector navigates here with a new
 * `?commodity=`, triggering a fresh (still cached, still bounded-
 * concurrency, still 429-retried) fetch for just that one commodity. No
 * auth required — public read-only data, same as `/news`.
 */
export default async function MarketPricesPage({ searchParams }: PageProps<"/market-prices">) {
  const rawSearchParams = await searchParams;
  const parsed = parseMarketPriceSearchParams(rawSearchParams);

  const result = await getMarketPrices([parsed.commodityId]);
  const prices = result.status === "ok" ? result.prices : [];
  const latestDate = getLatestPriceDate(prices);
  const isUpdatedToday = latestDate === todayIsoDate();

  return (
    <main className="flex-1 py-4 sm:py-6">
      <Container className="flex flex-col gap-4 sm:gap-5">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-balance text-foreground sm:text-2xl">
              Agricultural Market Rates
            </h1>
            {latestDate && (
              <LiveStatusPill
                label={isUpdatedToday ? "Updated today" : `Latest available: ${formatMandiDate(latestDate)}`}
                isLive={isUpdatedToday}
              />
            )}
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {latestDate ? formatMandiDate(latestDate) : "Daily mandi prices from Government of India sources"}
          </p>
        </div>

        {result.status !== "ok" || prices.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/20 py-16 text-center text-sm text-muted-foreground">
            Market rates temporarily unavailable.
          </div>
        ) : (
          <MarketPriceExplorer key={parsed.commodityId} prices={prices} selectedCommodityId={parsed.commodityId} />
        )}

        <MarketPriceAttribution />
      </Container>
    </main>
  );
}
