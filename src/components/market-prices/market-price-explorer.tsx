"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { CommoditySelectorDialog } from "@/components/market-prices/commodity-selector-dialog";
import { CommoditySummaryCard } from "@/components/market-prices/commodity-summary-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getMarketCommodity } from "@/lib/market-prices/commodities";
import { formatMandiDate, formatMandiPrice } from "@/lib/market-prices/format";
import { getCommodityStats, getLatestPriceDate } from "@/lib/market-prices/selectors";
import { formatStateLabel } from "@/lib/market-prices/state-labels";
import type { AgriculturalMarketPrice } from "@/lib/market-prices/types";

/**
 * The full `/market-prices` dashboard for one selected commodity — `prices`
 * is already scoped server-side to exactly that commodity (see the page
 * and `getMarketPrices`'s commodity-expansion audit note on why the wider
 * catalogue is never fetched all at once). Search/state/district/grade
 * filtering happens entirely client-side over this single-commodity
 * dataset; only *changing the commodity* triggers a real navigation (via
 * `CommoditySelectorDialog` → `router.push`), since that's the one filter
 * dimension that actually requires new server-fetched data.
 *
 * State display names are cleaned up for readability (`formatStateLabel` —
 * e.g. AGMARKNET's own "Keralam" shows as "Kerala") without ever changing
 * the underlying value used for filtering, which stays the API's raw
 * string throughout.
 *
 * The page renders this with `key={selectedCommodityId}` — switching
 * commodities is a real navigation to fresh server-fetched data, so React
 * fully remounts this component (fresh filter state) rather than needing
 * an effect to reset state/district/grade/search by hand.
 */
export function MarketPriceExplorer({
  prices,
  selectedCommodityId,
}: {
  prices: AgriculturalMarketPrice[];
  selectedCommodityId: string;
}) {
  const router = useRouter();
  const commodityLabel = getMarketCommodity(selectedCommodityId)?.label ?? "";

  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");

  const stateOptions = useMemo(
    () => Array.from(new Set(prices.map((price) => price.state))).sort((a, b) => formatStateLabel(a).localeCompare(formatStateLabel(b))),
    [prices],
  );
  const districtOptions = useMemo(() => {
    const scoped = stateFilter === "all" ? prices : prices.filter((price) => price.state === stateFilter);
    return Array.from(new Set(scoped.map((price) => price.district))).sort();
  }, [prices, stateFilter]);
  const gradeOptions = useMemo(
    () => Array.from(new Set(prices.map((price) => price.grade).filter((grade): grade is string => Boolean(grade)))).sort(),
    [prices],
  );

  function handleCommodityChange(id: string) {
    router.push(`/market-prices?commodity=${id}`, { scroll: false });
  }

  function handleStateChange(value: string) {
    setStateFilter(value);
    setDistrictFilter("all");
  }

  function handleClearFilters() {
    setSearch("");
    setStateFilter("all");
    setDistrictFilter("all");
    setGradeFilter("all");
  }

  const hasActiveFilters = search !== "" || stateFilter !== "all" || districtFilter !== "all" || gradeFilter !== "all";

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return prices.filter((price) => {
      if (stateFilter !== "all" && price.state !== stateFilter) return false;
      if (districtFilter !== "all" && price.district !== districtFilter) return false;
      if (gradeFilter !== "all" && price.grade !== gradeFilter) return false;
      if (query && !price.market.toLowerCase().includes(query) && !(price.variety ?? "").toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [prices, search, stateFilter, districtFilter, gradeFilter]);

  const summaryStats = getCommodityStats(prices, commodityLabel);
  const summaryDate = summaryStats ? getLatestPriceDate(prices) : null;

  return (
    <div className="flex flex-col gap-4">
      {summaryStats && summaryDate && (
        <CommoditySummaryCard
          commodity={commodityLabel}
          stats={summaryStats}
          dateLabel={formatMandiDate(summaryDate)}
        />
      )}

      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-2 sm:flex-row">
          <CommoditySelectorDialog selectedId={selectedCommodityId} onSelect={handleCommodityChange} />
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search market or variety…"
              aria-label="Search within this commodity's prices"
              className="h-9 pl-8 text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Select value={stateFilter} onValueChange={(value) => value && handleStateChange(value)}>
            <SelectTrigger className="w-full sm:w-40" aria-label="Filter by state">
              <SelectValue placeholder="State" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All states</SelectItem>
              {stateOptions.map((state) => (
                <SelectItem key={state} value={state}>
                  {formatStateLabel(state)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={districtFilter} onValueChange={(value) => value && setDistrictFilter(value)}>
            <SelectTrigger className="w-full sm:w-40" aria-label="Filter by district">
              <SelectValue placeholder="District" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All districts</SelectItem>
              {districtOptions.map((district) => (
                <SelectItem key={district} value={district}>
                  {district}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {gradeOptions.length > 0 && (
            <Select value={gradeFilter} onValueChange={(value) => value && setGradeFilter(value)}>
              <SelectTrigger className="w-full sm:w-40" aria-label="Filter by grade">
                <SelectValue placeholder="Grade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All grades</SelectItem>
                {gradeOptions.map((grade) => (
                  <SelectItem key={grade} value={grade}>
                    {grade}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">Today&apos;s Mandi Prices</h2>
        <p className="text-xs text-muted-foreground">
          {filtered.length} of {prices.length} price{prices.length === 1 ? "" : "s"}
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyFilterState
          commodityLabel={commodityLabel}
          stateFilter={stateFilter}
          onClearFilters={hasActiveFilters ? handleClearFilters : undefined}
        />
      ) : (
        <>
          {/* Mobile: compact stacked cards — no wide table, per the feature's own "don't overload mobile with too many columns" requirement. */}
          <div className="flex flex-col gap-2 sm:hidden">
            {filtered.map((price, index) => (
              <MandiPriceCard key={`${price.market}-${index}`} price={price} />
            ))}
          </div>

          {/* Desktop: a proper table. */}
          <div className="hidden overflow-x-auto rounded-xl border border-border/80 sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/80 bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Variety / Grade</th>
                  <th className="px-3 py-2 font-medium">Market</th>
                  <th className="px-3 py-2 font-medium">State</th>
                  <th className="px-3 py-2 font-medium">District</th>
                  <th className="px-3 py-2 text-right font-medium">Min</th>
                  <th className="px-3 py-2 text-right font-medium">Modal</th>
                  <th className="px-3 py-2 text-right font-medium">Max</th>
                  <th className="px-3 py-2 text-right font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((price, index) => (
                  <tr key={`${price.market}-${index}`} className="border-b border-border/60 last:border-0 even:bg-muted/20">
                    <td className="px-3 py-2 text-muted-foreground">
                      {[price.variety, price.grade].filter(Boolean).join(" · ") || "—"}
                    </td>
                    <td className="max-w-48 truncate px-3 py-2 text-muted-foreground">{price.market}</td>
                    <td className="px-3 py-2 text-muted-foreground">{formatStateLabel(price.state)}</td>
                    <td className="px-3 py-2 text-muted-foreground">{price.district}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                      {formatMandiPrice(price.minPrice)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums font-semibold text-primary">
                      {formatMandiPrice(price.modalPrice)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                      {formatMandiPrice(price.maxPrice)}
                    </td>
                    <td className="px-3 py-2 text-right text-xs text-muted-foreground">
                      {formatMandiDate(price.priceDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function EmptyFilterState({
  commodityLabel,
  stateFilter,
  onClearFilters,
}: {
  commodityLabel: string;
  stateFilter: string;
  onClearFilters: (() => void) | undefined;
}) {
  const stateSuffix = stateFilter !== "all" ? ` in ${formatStateLabel(stateFilter)}` : "";
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-10 text-center">
      <p className="text-sm text-muted-foreground">
        No {commodityLabel} prices found{stateSuffix} for the selected filters.
      </p>
      {onClearFilters && (
        <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
          Clear filters
        </Button>
      )}
    </div>
  );
}

function MandiPriceCard({ price }: { price: AgriculturalMarketPrice }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-border/80 bg-card p-3 shadow-sm">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-lg font-bold tabular-nums text-foreground">
          {formatMandiPrice(price.modalPrice)}
          <span className="ml-1 text-[11px] font-normal text-muted-foreground">/{price.unit}</span>
        </span>
        <span className="shrink-0 text-[11px] text-muted-foreground">{formatMandiDate(price.priceDate)}</span>
      </div>
      <p className="truncate text-xs text-muted-foreground">
        {price.market}, {price.district}, {formatStateLabel(price.state)}
      </p>
      {(price.variety || price.grade) && (
        <p className="text-[11px] text-muted-foreground">
          {price.variety && <>Variety: {price.variety}</>}
          {price.variety && price.grade && " · "}
          {price.grade && <>Grade: {price.grade}</>}
        </p>
      )}
      <div className="flex items-center gap-3 pt-0.5 text-xs">
        <span className="text-muted-foreground">
          Min <span className="font-medium text-foreground">{formatMandiPrice(price.minPrice)}</span>
        </span>
        <span className="text-muted-foreground">
          Max <span className="font-medium text-foreground">{formatMandiPrice(price.maxPrice)}</span>
        </span>
      </div>
    </div>
  );
}
