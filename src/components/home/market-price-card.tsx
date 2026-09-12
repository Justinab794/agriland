import { Wheat } from "lucide-react";

import { formatMandiPrice } from "@/lib/market-prices/format";
import type { AgriculturalMarketPrice } from "@/lib/market-prices/types";

/**
 * One compact homepage price card. Modal price is the prominent figure —
 * explicitly labeled "Modal price" rather than "Market price", since a
 * single mandi's modal price is not a national price and shouldn't read as
 * one (see the feature's own price-semantics requirements). Market/state
 * and the record's own reporting date are shown for the same reason: so a
 * user never mistakes one mandi's figure for a nationwide rate.
 */
export function MarketPriceCard({ price, dateLabel }: { price: AgriculturalMarketPrice; dateLabel: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-border/80 bg-card p-3 shadow-sm">
      <div className="flex items-center gap-1.5">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Wheat className="size-3.5" aria-hidden="true" />
        </span>
        <span className="truncate text-sm font-semibold text-foreground">{price.commodity}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-lg leading-none font-bold text-foreground">{formatMandiPrice(price.modalPrice)}</span>
        <span className="text-[11px] text-muted-foreground">/ {price.unit}</span>
      </div>
      <p className="text-[11px] text-muted-foreground">Modal price</p>
      <p className="truncate text-[11px] text-muted-foreground">
        {price.market}, {price.state} · {dateLabel}
      </p>
    </div>
  );
}
