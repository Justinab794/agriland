import { PriceRangeBar } from "@/components/market-prices/price-range-bar";
import { formatMandiPrice } from "@/lib/market-prices/format";
import type { CommodityPriceStats } from "@/lib/market-prices/selectors";

/**
 * The `/market-prices` dashboard's "selected commodity" summary — every
 * number here (`stats`) comes from `getCommodityStats()`, computed over the
 * real records currently in view, never fabricated. Replaces the reference
 * screenshots' fake historical sparkline with `PriceRangeBar`: a truthful,
 * same-day low→high visualization with the average modal marked, plus the
 * plain record count so "Average Modal" is never mistaken for a single
 * authoritative national price.
 */
export function CommoditySummaryCard({
  commodity,
  stats,
  dateLabel,
}: {
  commodity: string;
  stats: CommodityPriceStats;
  dateLabel: string;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-sm">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-foreground">{commodity}</h2>
        <span className="text-xs text-muted-foreground">{dateLabel}</span>
      </div>

      <PriceRangeBar low={stats.lowModal} modal={stats.averageModal} high={stats.highModal} size="lg" />

      <div className="grid grid-cols-3 gap-2">
        <StatTile label="Low Modal" value={stats.lowModal} />
        <StatTile label="Average Modal" value={stats.averageModal} />
        <StatTile label="High Modal" value={stats.highModal} />
      </div>

      <p className="text-center text-[11px] text-muted-foreground">
        Based on {stats.recordCount} real mandi report{stats.recordCount === 1 ? "" : "s"} today
      </p>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col items-center gap-0.5 rounded-lg bg-muted/50 px-2 py-2 text-center">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold tabular-nums text-foreground">{formatMandiPrice(value)}</span>
    </div>
  );
}
