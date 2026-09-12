import Link from "next/link";

import { MarketPriceCard } from "@/components/home/market-price-card";
import { MarketPriceAttribution } from "@/components/market-prices/market-price-attribution";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatMandiDate, todayIsoDate } from "@/lib/market-prices/format";
import { getLatestPriceDate, pickRepresentativePrices } from "@/lib/market-prices/service";
import type { MarketPriceFeedResult } from "@/lib/market-prices/types";
import { cn } from "@/lib/utils";

/**
 * Homepage "Agricultural Market Rates" section — replaces the previous
 * "Agricultural Products & Current Rates" placeholder (`ProductRatesSection`,
 * now removed), which showed no real figures at all. Real, government-
 * sourced daily mandi prices only: `result` is whatever
 * `getMarketPrices()` (`src/lib/market-prices/service.ts`) already resolved
 * server-side in `src/app/page.tsx` — this component never fetches, never
 * calls the upstream API itself, and never fabricates a price, a trend, or
 * a percentage change (none of which the source provides).
 *
 * Deliberately says "Today's mandi prices" / "Updated today" only when the
 * data actually is from today (compared against the record's own
 * `priceDate`, never assumed) — otherwise "Latest available: …", per the
 * feature's explicit data-freshness requirement. Never "Live Prices": this
 * is daily-granularity government data, not intraday.
 */
export function MarketRatesSection({ result }: { result: MarketPriceFeedResult }) {
  const prices = result.status === "ok" ? pickRepresentativePrices(result.prices) : [];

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
            <Badge variant="secondary">{statusLabel}</Badge>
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

      <div className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
        {prices.map((price) => (
          <div key={price.commodity} className="w-[168px] shrink-0 sm:w-auto">
            <MarketPriceCard price={price} dateLabel={formatMandiDate(price.priceDate)} />
          </div>
        ))}
      </div>

      <MarketPriceAttribution />
    </div>
  );
}
