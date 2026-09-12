import { getCropVisual } from "@/components/market-prices/crop-icons";
import { PriceRangeBar } from "@/components/market-prices/price-range-bar";
import { getMarketCommodityByLabel } from "@/lib/market-prices/commodities";
import { formatMandiPrice } from "@/lib/market-prices/format";
import type { AgriculturalMarketPrice } from "@/lib/market-prices/types";

/**
 * One compact homepage ticker row. Modal price is the prominent number
 * (never labeled "Market price" — see this feature's price-semantics
 * requirements), with `PriceRangeBar` showing today's real low/high around
 * it — never a fake sparkline or a day-over-day change/percentage (the
 * source has no previous-day data for this resource; see the commodity-
 * expansion audit). Each crop now gets its own hand-authored icon and a
 * subtle, crop-specific accent color (`getCropVisual`) instead of every
 * commodity sharing one generic Wheat icon — those colors identify the
 * crop only, never price direction, since there is no legitimate
 * day-over-day comparison to color-code here.
 */
export function MarketPriceTickerRow({ price, dateLabel }: { price: AgriculturalMarketPrice; dateLabel: string }) {
  const commodityId = getMarketCommodityByLabel(price.commodity)?.id ?? "";
  const { Icon, badgeClassName } = getCropVisual(commodityId);

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-card px-3 py-2.5 shadow-sm">
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${badgeClassName}`}>
        <Icon className="size-4.5" aria-hidden="true" />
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
