import { BarChart3 } from "lucide-react";
import Link from "next/link";

import { MarketPriceTickerRow } from "@/components/home/market-price-ticker-row";
import { LiveStatusPill } from "@/components/market-prices/live-status-pill";
import { MarketPriceAttribution } from "@/components/market-prices/market-price-attribution";
import { HOMEPAGE_COMMODITY_IDS, getMarketCommodity } from "@/lib/market-prices/commodities";
import { formatMandiDate, todayIsoDate } from "@/lib/market-prices/format";
import { getLatestPriceDate, pickRepresentativePrices } from "@/lib/market-prices/selectors";
import type { AgriculturalMarketPrice, MarketPriceFeedResult } from "@/lib/market-prices/types";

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
 * Rebuilt to match `reference-market-rate.png`'s own header composition:
 * icon + "Agricultural Market Rates" heading with a subtitle beneath it,
 * a "Live Updates" pill and "View all →" on the same row. "Live Updates"
 * is still the same honest `LiveStatusPill` underneath — it only pulses
 * and only reads "Live Updates" when the data really is from today;
 * otherwise it falls back to a plain "Latest available: …" label, never a
 * fake "live" signal over stale data. `MarketPriceTickerRow` cards sit in
 * a single horizontally-scrolling rail below (matching the reference's
 * dense, scannable card-rail treatment) instead of a full-width vertical
 * list.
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
    ? "Live Updates"
    : `Latest available: ${formatMandiDate(latestDate!)}`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary sm:size-9">
            <BarChart3 className="size-4" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-bold tracking-tight text-foreground sm:text-xl">
              Agricultural Market Rates
            </h2>
            <p className="text-[11px] text-muted-foreground sm:text-sm">
              Stay informed with the latest mandi prices
            </p>
          </div>
        </div>
        <div className="ml-10 flex shrink-0 items-center gap-3 sm:ml-0 sm:flex-col sm:items-end sm:gap-1.5">
          <LiveStatusPill label={statusLabel} isLive={isUpdatedToday} />
          <Link href="/market-prices" className="text-xs font-semibold text-primary sm:text-sm">
            View all →
          </Link>
        </div>
      </div>

      {/* No `-mx-4 ... px-4` bleed here (unlike an earlier draft) —
          harmless either way, but not the actual cause of the mobile bug
          below.

          `[contain:layout]` is the real fix. Diagnosed under genuine
          MOBILE viewport emulation (Playwright `isMobile: true`, matching
          a real Android phone — desktop-mode Chromium at a narrow window
          size never reproduces this): `window.innerWidth` itself — not
          just `scrollWidth` — was inflating to a constant 517px on this
          page regardless of the declared viewport width, and toggling
          this exact rail's `display` was the one change that moved it.
          Mobile Chromium's viewport-sizing pass evidently still counts a
          horizontally-scrolling row's full, un-clipped child layout
          extent toward the page's overall content width even though
          `overflow-x: auto` visually clips and scrolls it correctly —
          `w-full`/`min-w-0` alone did not stop this. CSS `contain: layout`
          tells the browser this element's internal layout can never
          affect anything outside its own box, which is exactly the
          missing guarantee; it does not disable the rail's own scrolling
          in any way. */}
      <div className="flex snap-x gap-2 overflow-x-auto pb-1 [contain:layout]">
        {prices.map((price) => (
          <div key={price.commodity} className="snap-start">
            <MarketPriceTickerRow price={price} dateLabel={formatMandiDate(price.priceDate)} />
          </div>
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
