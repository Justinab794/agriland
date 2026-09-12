"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { CommoditySummaryCard } from "@/components/market-prices/commodity-summary-card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MARKET_COMMODITIES } from "@/lib/market-prices/commodities";
import { formatMandiDate, formatMandiPrice } from "@/lib/market-prices/format";
import { getCommodityStats, getLatestPriceDate } from "@/lib/market-prices/selectors";
import type { AgriculturalMarketPrice } from "@/lib/market-prices/types";

/**
 * The full `/market-prices` dashboard — filters entirely client-side over
 * the single already-fetched, cached dataset `getMarketPrices()` resolved
 * server-side (see the page). Changing a filter never triggers a new
 * upstream request, exactly like the admin content managers'
 * fetch-once/filter-client-side pattern (`AdminLandManager` and siblings).
 *
 * The commodity filter now doubles as the "selected commodity" for the
 * summary dashboard at the top — picking "Wheat" here both narrows the
 * list below AND drives `CommoditySummaryCard`'s Low/Average/High Modal
 * stats, computed by `getCommodityStats()` over every real Wheat record
 * currently in the dataset (not just the ones the other filters currently
 * show), so the summary always reflects the whole commodity regardless of
 * a state/district/search narrowing applied on top.
 *
 * Commodity options are limited to AgriLand's curated, source-verified
 * list (`src/lib/market-prices/commodities.ts`) — never an arbitrary
 * free-text commodity search against the upstream API, since only these
 * 13 have had their exact source spelling verified. State/District/Grade
 * options are derived from whatever the fetched data actually contains,
 * not a hardcoded list.
 */
export function MarketPriceExplorer({ prices }: { prices: AgriculturalMarketPrice[] }) {
  const commodityOptions = useMemo(() => {
    const present = new Set(prices.map((price) => price.commodity));
    return MARKET_COMMODITIES.map((commodity) => commodity.label).filter((label) => present.has(label));
  }, [prices]);

  const [search, setSearch] = useState("");
  const [commodityFilter, setCommodityFilter] = useState(commodityOptions[0] ?? "all");
  const [stateFilter, setStateFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");

  const stateOptions = useMemo(
    () => Array.from(new Set(prices.map((price) => price.state))).sort(),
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

  function handleStateChange(value: string) {
    setStateFilter(value);
    setDistrictFilter("all");
  }

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return prices.filter((price) => {
      if (commodityFilter !== "all" && price.commodity !== commodityFilter) return false;
      if (stateFilter !== "all" && price.state !== stateFilter) return false;
      if (districtFilter !== "all" && price.district !== districtFilter) return false;
      if (gradeFilter !== "all" && price.grade !== gradeFilter) return false;
      if (
        query &&
        !price.commodity.toLowerCase().includes(query) &&
        !price.market.toLowerCase().includes(query) &&
        !(price.variety ?? "").toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [prices, search, commodityFilter, stateFilter, districtFilter, gradeFilter]);

  const summaryStats = commodityFilter !== "all" ? getCommodityStats(prices, commodityFilter) : null;
  const summaryDate = summaryStats ? getLatestPriceDate(prices.filter((p) => p.commodity === commodityFilter)) : null;

  return (
    <div className="flex flex-col gap-4">
      {summaryStats && summaryDate && (
        <CommoditySummaryCard
          commodity={commodityFilter}
          stats={summaryStats}
          dateLabel={formatMandiDate(summaryDate)}
        />
      )}

      <div className="flex flex-col gap-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search commodity, market, variety…"
            aria-label="Search market prices"
            className="h-9 pl-8 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Select value={commodityFilter} onValueChange={(value) => value && setCommodityFilter(value)}>
            <SelectTrigger className="w-full sm:w-40" aria-label="Filter by commodity">
              <SelectValue placeholder="Commodity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All commodities</SelectItem>
              {commodityOptions.map((commodity) => (
                <SelectItem key={commodity} value={commodity}>
                  {commodity}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={stateFilter} onValueChange={(value) => value && handleStateChange(value)}>
            <SelectTrigger className="w-full sm:w-40" aria-label="Filter by state">
              <SelectValue placeholder="State" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All states</SelectItem>
              {stateOptions.map((state) => (
                <SelectItem key={state} value={state}>
                  {state}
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

      <div>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Today&apos;s Mandi Prices</h2>
          <p className="text-xs text-muted-foreground">
            {filtered.length} of {prices.length} price{prices.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
          No market prices match.
        </div>
      ) : (
        <>
          {/* Mobile: compact stacked cards — no wide table, per the feature's own "don't overload mobile with too many columns" requirement. */}
          <div className="flex flex-col gap-2 sm:hidden">
            {filtered.map((price, index) => (
              <MandiPriceCard key={`${price.commodity}-${price.market}-${index}`} price={price} />
            ))}
          </div>

          {/* Desktop: a proper table. */}
          <div className="hidden overflow-x-auto rounded-xl border border-border/80 sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/80 bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Commodity</th>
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
                  <tr
                    key={`${price.commodity}-${price.market}-${index}`}
                    className="border-b border-border/60 last:border-0 even:bg-muted/20"
                  >
                    <td className="px-3 py-2 font-medium text-foreground">{price.commodity}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {[price.variety, price.grade].filter(Boolean).join(" · ") || "—"}
                    </td>
                    <td className="max-w-48 truncate px-3 py-2 text-muted-foreground">{price.market}</td>
                    <td className="px-3 py-2 text-muted-foreground">{price.state}</td>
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
      <p className="truncate text-xs font-medium text-foreground">{price.commodity}</p>
      <p className="truncate text-xs text-muted-foreground">
        {price.market}, {price.district}, {price.state}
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
