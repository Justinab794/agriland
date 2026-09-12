import { Wheat } from "lucide-react";

import { PriceRangeBar } from "@/components/market-prices/price-range-bar";
import { formatMandiPrice } from "@/lib/market-prices/format";
import type { AgriculturalMarketPrice } from "@/lib/market-prices/types";

/**
 * One compact homepage ticker row — replaces the previous boxed
 * `MarketPriceCard` grid/rail with a denser, full-width stock-ticker-style
 * list (visual direction from the reference screenshots), while keeping
 * every figure real: modal price is the prominent number (never labeled
 * "Market price" — see this feature's price-semantics requirements), and
 * `PriceRangeBar` shows today's real low/high around it instead of the
 * reference's fabricated sparkline/percentage-change columns, which this
 * feature never reproduces (see the market-prices service's own
 * data-correctness notes).
 */
export function MarketPriceTickerRow({ price, dateLabel }: { price: AgriculturalMarketPrice; dateLabel: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-card px-3 py-2.5 shadow-sm">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Wheat className="size-4" aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-sm font-semibold text-foreground">{price.commodity}</span>
          <span className="shrink-0 text-sm font-bold tabular-nums text-foreground">
            {formatMandiPrice(price.modalPrice)}
            <span className="ml-0.5 text-[10px] font-normal text-muted-foreground">/{price.unit}</span>
          </span>
        </div>
        <p className="truncate text-[11px] text-muted-foreground">
          {price.market}, {price.state} · {dateLabel}
        </p>
        <div className="mt-1">
          <PriceRangeBar low={price.minPrice} modal={price.modalPrice} high={price.maxPrice} />
        </div>
      </div>
    </div>
  );
}
