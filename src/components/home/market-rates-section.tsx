import Link from "next/link";

import { MarketPriceTickerRow } from "@/components/home/market-price-ticker-row";
import { LiveStatusPill } from "@/components/market-prices/live-status-pill";
import { MarketPriceAttribution } from "@/components/market-prices/market-price-attribution";
import { buttonVariants } from "@/components/ui/button";
import { HOMEPAGE_COMMODITY_IDS, getMarketCommodity } from "@/lib/market-prices/commodities";
import { formatMandiDate, todayIsoDate } from "@/lib/market-prices/format";
import { getLatestPriceDate, pickRepresentativePrices } from "@/lib/market-prices/selectors";
import type { AgriculturalMarketPrice, MarketPriceFeedResult } from "@/lib/market-prices/types";
import { cn } from "@/lib/utils";

/**
 * Homepage "Agricultural Market Rates" section — real, government-sourced
 * daily mandi prices only: `result` is whatever `getMarketPrices()`
 * (`src/lib/market-prices/service.ts`) already resolved server-side in
 * `src/app/page.tsx`, scoped to exactly `HOMEPAGE_COMMODITY_IDS` (see that
 * function's own doc comment on why the homepage never fetches the wider
 * catalogue) — this component never fetches, never calls the upstream API
 * itself, and never fabricates a price, a trend, or a percentage change
 * (none of which the source provides).
 *
 * A dense, full-width vertical list of `MarketPriceTickerRow`s — every row
 * already fits its own width, so this needs no internal horizontal scroll
 * on mobile at all. "Updated today" is a live-pulsing status pill
 * (`LiveStatusPill`) — but only pulses when the data really is from today;
 * otherwise it's a plain "Latest available: …" label, never a fake "live"
 * signal over stale data.
 */
export function MarketRatesSection({ result }: { result: MarketPriceFeedResult }) {
  const prices = result.status === "ok" ? orderForHomepage(pickRepresentativePrices(result.prices)) : [];

  if (result.status !== "ok" || prices.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
          Agricultural Market Rates
        </h2>
        <p className="rounded-xl border border-dashed border-border bg-background/60 py-8 text-center text-sm text-muted-foreground">
          Market rates temporarily unavailable.
        </p>
      </div>
    );
  }

  const latestDate = getLatestPriceDate(prices);
  const isUpdatedToday = latestDate === todayIsoDate();
  const statusLabel = isUpdatedToday
    ? "Updated today"
    : `Latest available: ${formatMandiDate(latestDate!)}`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
              Agricultural Market Rates
            </h2>
            <LiveStatusPill label={statusLabel} isLive={isUpdatedToday} />
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">Today&apos;s mandi prices</p>
        </div>
        <Link
          href="/market-prices"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "shrink-0")}
        >
          View all market rates →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {prices.map((price) => (
          <MarketPriceTickerRow key={price.commodity} price={price} dateLabel={formatMandiDate(price.priceDate)} />
        ))}
      </div>

      <MarketPriceAttribution />
    </div>
  );
}

/** Re-orders to match `HOMEPAGE_COMMODITY_IDS`'s intended featured order — `pickRepresentativePrices` otherwise follows the full catalogue's category-grouped order, which doesn't match the homepage's own featured-set order (e.g. Cotton would land after Onion/Potato instead of in its intended spot). */
function orderForHomepage(prices: AgriculturalMarketPrice[]): AgriculturalMarketPrice[] {
  const byLabel = new Map(prices.map((price) => [price.commodity, price]));
  return HOMEPAGE_COMMODITY_IDS.map((id) => {
    const label = getMarketCommodity(id)?.label;
    return label ? byLabel.get(label) : undefined;
  }).filter((price): price is AgriculturalMarketPrice => price !== undefined);
}
