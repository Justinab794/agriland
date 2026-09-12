/** Single source of truth for reading `/products` query params, shared by the page and any future "active filters" UI — mirrors `parseListingSearchParams` in `src/lib/listings/query-params.ts`. */

export type ProductPageSearchParams = Record<string, string | string[] | undefined>;

export interface ParsedProductSearchParams {
  /** A `product_categories.slug`, not validated here — the page resolves it against the real active category list and silently ignores an unknown slug rather than erroring. */
  categorySlug?: string;
  query?: string;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseProductSearchParams(
  searchParams: ProductPageSearchParams,
): ParsedProductSearchParams {
  return {
    categorySlug: first(searchParams.category),
    query: first(searchParams.q)?.trim() || undefined,
  };
}
