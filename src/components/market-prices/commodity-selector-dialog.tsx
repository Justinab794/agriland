"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  MARKET_COMMODITIES,
  MARKET_COMMODITY_CATEGORY_LABEL,
  type MarketCommodityCategory,
} from "@/lib/market-prices/commodities";

/**
 * Compact, searchable commodity picker for `/market-prices` — replaces a
 * plain native `<select>`, which would be dozens of items tall on mobile
 * once the catalogue grew past 13 commodities. The trigger itself stays a
 * single compact button; the actual list only appears in a `Dialog`
 * (matching this codebase's existing picker pattern — see
 * `LocationPickerDialog`), grouped by category and filterable by a search
 * box, so finding e.g. "Arecanut" or "Rubber" among ~50 commodities never
 * means scrolling a giant native dropdown.
 */
export function CommoditySelectorDialog({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selected = MARKET_COMMODITIES.find((commodity) => commodity.id === selectedId);

  const grouped = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = query
      ? MARKET_COMMODITIES.filter((commodity) => commodity.label.toLowerCase().includes(query))
      : MARKET_COMMODITIES;

    const groups = new Map<MarketCommodityCategory, typeof MARKET_COMMODITIES>();
    for (const commodity of filtered) {
      const existing = groups.get(commodity.category);
      if (existing) {
        existing.push(commodity);
      } else {
        groups.set(commodity.category, [commodity]);
      }
    }
    return groups;
  }, [search]);

  function handleSelect(id: string) {
    onSelect(id);
    setOpen(false);
    setSearch("");
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className="w-full justify-between font-normal sm:w-48"
        aria-haspopup="dialog"
      >
        <span className="truncate">{selected?.label ?? "Select commodity"}</span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[80vh] flex-col gap-3 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Select commodity</DialogTitle>
          </DialogHeader>

          <div className="relative shrink-0">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search commodities…"
              aria-label="Search commodities"
              className="h-9 pl-8 text-sm"
            />
          </div>

          <div className="flex-1 overflow-y-auto">
            {grouped.size === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No commodities match.</p>
            ) : (
              Array.from(grouped.entries()).map(([category, commodities]) => (
                <div key={category} className="mb-3 last:mb-0">
                  <p className="mb-1 px-1 text-xs font-medium text-muted-foreground">
                    {MARKET_COMMODITY_CATEGORY_LABEL[category]}
                  </p>
                  <div className="flex flex-col gap-0.5">
                    {commodities.map((commodity) => (
                      <button
                        key={commodity.id}
                        type="button"
                        onClick={() => handleSelect(commodity.id)}
                        className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:bg-muted"
                      >
                        <span className={commodity.id === selectedId ? "font-medium text-primary" : "text-foreground"}>
                          {commodity.label}
                        </span>
                        {commodity.id === selectedId && (
                          <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
