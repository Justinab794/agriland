import { formatMandiPrice } from "@/lib/market-prices/format";
import { cn } from "@/lib/utils";

/**
 * Truthful "today's price range" visualization — replaces the fake
 * historical sparkline/percentage-change styling from the reference
 * screenshots (a separate, unrelated mock prototype; see this feature's
 * data-correctness notes). Built entirely from the same real
 * min/modal/max figures already shown as text elsewhere — a marker's
 * position between `low` and `high` is never anything but
 * `(modal - low) / (high - low)`, and never implies day-over-day movement
 * or historical trend. Uses only the app's primary green accent (never a
 * red/green pair), since there is no legitimate "up is good, down is bad"
 * comparison being made here — this is a single day's distribution, not a
 * gain/loss signal — and the accompanying low/high numbers mean the
 * information is never conveyed by color alone.
 */
export function PriceRangeBar({
  low,
  modal,
  high,
  size = "sm",
}: {
  low: number;
  modal: number;
  high: number;
  size?: "sm" | "lg";
}) {
  const span = high - low;
  const position = span > 0 ? ((modal - low) / span) * 100 : 50;
  const clamped = Math.min(100, Math.max(0, position));

  return (
    <div className="flex items-center gap-1.5">
      <span className={cn("shrink-0 tabular-nums text-muted-foreground", size === "lg" ? "text-xs" : "text-[10px]")}>
        {formatMandiPrice(low)}
      </span>
      <div
        className={cn("relative flex-1 rounded-full bg-muted", size === "lg" ? "h-1.5" : "h-1")}
        role="img"
        aria-label={`Today's price range: low ${formatMandiPrice(low)}, modal ${formatMandiPrice(modal)}, high ${formatMandiPrice(high)}`}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-primary/25"
          style={{ width: `${clamped}%` }}
          aria-hidden="true"
        />
        <div
          className={cn(
            "absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full bg-primary ring-2 ring-background",
            size === "lg" ? "size-3" : "size-2",
          )}
          style={{ left: `${clamped}%` }}
          aria-hidden="true"
        />
      </div>
      <span className={cn("shrink-0 tabular-nums text-muted-foreground", size === "lg" ? "text-xs" : "text-[10px]")}>
        {formatMandiPrice(high)}
      </span>
    </div>
  );
}
