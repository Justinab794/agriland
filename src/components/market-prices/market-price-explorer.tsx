"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatMandiDate, formatMandiPrice } from "@/lib/market-prices/format";
import type { AgriculturalMarketPrice } from "@/lib/market-prices/types";

/**
 * The full `/market-prices` filterable list — filters entirely client-side
 * over the single already-fetched, cached dataset `getMarketPrices()`
 * resolved server-side (see the page). Changing a filter never triggers a
 * new upstream request, exactly like the admin content managers'
 * fetch-once/filter-client-side pattern (`AdminLandManager` and siblings).
 *
 * Commodity options are limited to AgriLand's curated, source-verified
 * list (`src/lib/market-prices/commodities.ts`) — never an arbitrary
 * free-text commodity search against the upstream API, since only these
 * 13 have had their exact source spelling verified. State/District options
 * are derived from whatever the fetched data actually contains, not a
 * hardcoded list of Indian states.
 */
export function MarketPriceExplorer({ prices }: { prices: AgriculturalMarketPrice[] }) {
  const [search, setSearch] = useState("");
  const [commodityFilter, setCommodityFilter] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");

  const commodityOptions = useMemo(
    () => Array.from(new Set(prices.map((price) => price.commodity))).sort(),
    [prices],
  );
  const stateOptions = useMemo(
    () => Array.from(new Set(prices.map((price) => price.state))).sort(),
    [prices],
  );
  const districtOptions = useMemo(() => {
    const scoped = stateFilter === "all" ? prices : prices.filter((price) => price.state === stateFilter);
    return Array.from(new Set(scoped.map((price) => price.district))).sort();
  }, [prices, stateFilter]);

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
  }, [prices, search, commodityFilter, stateFilter, districtFilter]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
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
        <div className="flex gap-2">
          <Select value={commodityFilter} onValueChange={(value) => value && setCommodityFilter(value)}>
            <SelectTrigger className="w-1/3 sm:w-40">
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
            <SelectTrigger className="w-1/3 sm:w-40">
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
            <SelectTrigger className="w-1/3 sm:w-40">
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
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        {filtered.length} of {prices.length} price{prices.length === 1 ? "" : "s"}
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
          No market prices match.
        </div>
      ) : (
        <>
          {/* Mobile: compact stacked list — no wide table, per the feature's own "don't overload mobile with too many columns" requirement. */}
          <div className="flex flex-col gap-2 sm:hidden">
            {filtered.map((price, index) => (
              <div
                key={`${price.commodity}-${price.market}-${index}`}
                className="flex flex-col gap-1 rounded-xl border border-border/80 bg-card p-3 shadow-sm"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-foreground">{price.commodity}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {formatMandiDate(price.priceDate)}
                  </span>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {price.market} · {price.district}, {price.state}
                </p>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-muted-foreground">
                    Min <span className="font-medium text-foreground">{formatMandiPrice(price.minPrice)}</span>
                  </span>
                  <span className="text-primary">
                    Modal <span className="font-semibold">{formatMandiPrice(price.modalPrice)}</span>
                  </span>
                  <span className="text-muted-foreground">
                    Max <span className="font-medium text-foreground">{formatMandiPrice(price.maxPrice)}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: a proper table. */}
          <div className="hidden overflow-x-auto rounded-xl border border-border/80 sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/80 bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Commodity</th>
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
