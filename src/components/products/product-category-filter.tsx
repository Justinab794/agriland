import Link from "next/link";

import type { ProductCategory } from "@/lib/products/types";
import { cn } from "@/lib/utils";

/**
 * Category filter chips for `/products` — plain server-rendered `Link`s
 * (no client state), each toggling `?category=<slug>` while preserving `q`.
 * Kept deliberately simpler than `/listings`' `MobileFilterSheet`/quick-filter
 * infrastructure: one filter dimension, not several, so a horizontal chip
 * row is the whole filter UI rather than one row among many.
 */
export function ProductCategoryFilter({
  categories,
  selectedSlug,
  query,
}: {
  categories: ProductCategory[];
  selectedSlug?: string;
  query?: string;
}) {
  function hrefFor(slug?: string): string {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (slug) params.set("category", slug);
    const qs = params.toString();
    return qs ? `/products?${qs}` : "/products";
  }

  const chipClass = (active: boolean) =>
    cn(
      "shrink-0 touch-manipulation rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors sm:text-sm",
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border/80 bg-card text-foreground hover:border-primary/40",
    );

  return (
    <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
      <Link href={hrefFor(undefined)} className={chipClass(!selectedSlug)}>
        All Categories
      </Link>
      {categories.map((category) => (
        <Link
          key={category.id}
          href={hrefFor(category.slug)}
          className={chipClass(selectedSlug === category.slug)}
        >
          {category.name}
        </Link>
      ))}
    </div>
  );
}
