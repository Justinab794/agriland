import { SearchX } from "lucide-react";

import { ProductCard } from "@/components/products/product-card";
import type { ProductCardView } from "@/lib/products/card-view";

/** Mirrors `ListingGrid`'s `variant="marketplace"` grid/empty-state shape exactly. */
export function ProductGrid({
  products,
  isAuthenticated,
  emptyMessage = "No products match your search yet. Try a different category or search term.",
}: {
  products: ProductCardView[];
  isAuthenticated: boolean;
  emptyMessage?: string;
}) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 py-14 text-center">
        <SearchX className="size-6 text-muted-foreground/50" aria-hidden="true" />
        <p className="text-sm font-medium text-foreground">No matching products</p>
        <p className="max-w-xs text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-muted/60 p-2 sm:p-2.5">
      <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-2 lg:gap-3.5">
        {products.map((product, index) => (
          <div
            key={product.id}
            // Short, barely-staggered fade — this remounts on every category/
            // search change (a new Suspense cycle, see `/products/page.tsx`),
            // so a long entrance animation here directly adds to how sluggish
            // switching categories *feels*, independent of how fast the data
            // actually loaded. Capped stagger + short duration keeps the
            // "content just appeared" cue without it becoming its own delay.
            className="min-w-0 fill-mode-both animate-in fade-in duration-200"
            style={{ animationDelay: `${Math.min(index, 8) * 20}ms` }}
          >
            <ProductCard product={product} isAuthenticated={isAuthenticated} />
          </div>
        ))}
      </div>
    </div>
  );
}
