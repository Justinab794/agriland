import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ProductPageSearchParams } from "@/lib/products/query-params";

/**
 * Search bar for `/products` — same native/server-renderable GET-form shape
 * as `ListingsSearchBar` (no client state needed: the page already knows
 * the current query string, and a plain form submission is all `q` needs).
 * Deliberately a plain `Input`, not `SearchInput` — that component's
 * autocomplete is built entirely around land-listing geography/title data
 * and would need a real rewrite to mean anything for products; a simple
 * search box is the right amount of feature for this marketplace's first
 * version.
 */
export function ProductSearchBar({ searchParams }: { searchParams: ProductPageSearchParams }) {
  const preserved = Object.entries(searchParams).filter(([key]) => key !== "q");

  return (
    <form
      action="/products"
      method="get"
      className="flex w-full items-center gap-2 rounded-full bg-card p-2 shadow-md ring-1 ring-primary/15"
    >
      <Search className="ml-2 size-4 shrink-0 text-muted-foreground sm:size-5" aria-hidden="true" />
      <Input
        name="q"
        defaultValue={typeof searchParams.q === "string" ? searchParams.q : ""}
        placeholder="Search products, brands…"
        aria-label="Search products or brands"
        className="h-9 flex-1 border-none bg-transparent text-sm shadow-none focus-visible:ring-0"
      />
      {preserved.map(([key, value]) =>
        (Array.isArray(value) ? value : [value]).map(
          (single, index) =>
            single !== undefined && (
              <input key={`${key}-${index}`} type="hidden" name={key} value={single} />
            ),
        ),
      )}
      <Button
        type="submit"
        size="icon-lg"
        className="shrink-0 touch-manipulation rounded-full"
        aria-label="Search"
      >
        <Search className="size-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
