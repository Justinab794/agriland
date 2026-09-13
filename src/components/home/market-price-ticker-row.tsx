import Image from "next/image";

import { getCropVisual } from "@/components/market-prices/crop-icons";
import { getMarketCommodityByLabel } from "@/lib/market-prices/commodities";
import { formatMandiPrice } from "@/lib/market-prices/format";
import type { AgriculturalMarketPrice } from "@/lib/market-prices/types";

/**
 * One compact homepage market-rate card — rebuilt to match
 * `reference-market-rate.png`'s own card composition: a circular
 * photographic commodity swatch on the left (real, locally-generated
 * photos — see `crop-icons.tsx`'s `photoSrc`; `maize`/`cotton` fall back
 * to their existing hand-authored icon badge until their own photos can
 * be generated), commodity name + price/unit stacked to its right.
 *
 * Deliberately still has NO percentage-change/arrow indicator: the
 * reference shows one, but this feature's own government data source
 * (data.gov.in AGMARKNET) is a rolling current-day-only snapshot with no
 * previous-day data to compare against — fabricating a trend here would
 * be an invented marketplace fact, which this project's own rules (and
 * this task's own explicit "do not fabricate" instruction) both forbid.
 * The reference controls the visual design; the app's real data controls
 * what's actually shown.
 */
export function MarketPriceTickerRow({ price, dateLabel }: { price: AgriculturalMarketPrice; dateLabel: string }) {
  const commodityId = getMarketCommodityByLabel(price.commodity)?.id ?? "";
  const { Icon, badgeClassName, photoSrc } = getCropVisual(commodityId);

  return (
    <div className="flex w-[9.5rem] shrink-0 items-center gap-2.5 rounded-xl border border-border/70 bg-card px-3 py-2.5 shadow-sm sm:w-44 sm:gap-3 sm:px-4 sm:py-3">
      {photoSrc ? (
        <span className="relative size-11 shrink-0 overflow-hidden rounded-full bg-muted sm:size-14">
          <Image src={photoSrc} alt="" fill sizes="56px" className="object-cover" />
        </span>
      ) : (
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-full sm:size-14 ${badgeClassName}`}>
          <Icon className="size-5 sm:size-6" aria-hidden="true" />
        </span>
      )}
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="line-clamp-1 text-xs font-semibold text-foreground sm:text-sm">{price.commodity}</span>
        <span className="text-xs font-bold tabular-nums text-foreground sm:text-sm">
          {formatMandiPrice(price.modalPrice)}
          <span className="ml-0.5 text-[10px] font-normal text-muted-foreground">/{price.unit}</span>
        </span>
      </div>
      <span className="sr-only">{dateLabel}</span>
    </div>
  );
}
