import type { Metadata } from "next";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { ResumePendingAction } from "@/components/listings/resume-pending-action";
import { ListProductCtaBanner } from "@/components/products/list-product-cta-banner";
import { ProductCategoryFilter } from "@/components/products/product-category-filter";
import { ProductGrid } from "@/components/products/product-grid";
import { ProductGridSkeleton } from "@/components/products/product-grid-skeleton";
import { ProductSearchBar } from "@/components/products/product-search-bar";
import { productToCardView } from "@/lib/products/card-view";
import type { ProductCategory } from "@/lib/products/types";
import { getActiveProductCategories, searchPublishedProducts } from "@/lib/products/queries";
import { parseProductSearchParams } from "@/lib/products/query-params";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Agricultural Products",
};

/**
 * `/products` — the public Agricultural Products marketplace (Agri
 * Products & Prices UX revision). Real data only: `public.products` /
 * `public.product_categories` / `public.product_images` via
 * `searchPublishedProducts`, scoped to `status = 'published'` by that
 * query's own `.eq("status", "published")` — RLS independently enforces
 * the same restriction regardless. No mock data anywhere on this page.
 * Browsing requires no authentication; only saving a product (see
 * `SaveProductButton`) or clicking through to List Your Product gates on
 * sign-in, via the existing auth-modal/resume pattern.
 *
 * Performance: the page shell (hero, search bar, category chips, CTA
 * banner) never waits on the product query. Only `ProductResults` — the
 * part that actually depends on `searchPublishedProducts` (itself a
 * `products` select plus a batched category/image/vendor-name
 * "attachContext" pass) — is async and Suspense-wrapped, keyed by the
 * current filters so switching category triggers exactly one fresh
 * Suspense cycle for just that region. Combined with
 * `ProductCategoryFilter`'s client-side transition (instant chip
 * highlight, no full-page blank state), a category tap now shows visual
 * feedback immediately and only the grid area shows a skeleton while the
 * real (still live, still server-filtered) data streams in — never a fake
 * loading animation standing in for real work.
 */
export default async function ProductsPage({
  searchParams,
}: PageProps<"/products">) {
  const rawSearchParams = await searchParams;
  const { categorySlug, query } = parseProductSearchParams(rawSearchParams);

  // Independent reads — parallelized rather than the previous sequential
  // `await getAuthUser()` then `await getActiveProductCategories()`, which
  // paid for two full network round trips back-to-back before the page
  // could render anything at all.
  const [user, categories] = await Promise.all([
    getAuthUser(),
    getActiveProductCategories().catch((error: unknown) => {
      console.error("ProductsPage: failed to load categories", error);
      return [] as ProductCategory[];
    }),
  ]);
  const isAuthenticated = Boolean(user);
  const selectedCategory = categorySlug
    ? categories.find((category) => category.slug === categorySlug)
    : undefined;

  return (
    <>
      <Suspense fallback={null}>
        <ResumePendingAction />
      </Suspense>
      <main className="flex-1 py-4 sm:py-6">
        <Container className="flex flex-col gap-4 sm:gap-5">
          <section className="flex flex-col gap-3 rounded-2xl border border-primary/15 bg-gradient-to-b from-primary/[0.06] to-transparent p-4 sm:gap-4 sm:p-6">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-semibold tracking-tight text-balance text-foreground sm:text-2xl">
                Agricultural Products
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Seeds, fertilizers, tools, and more — direct from vendors across India.
              </p>
            </div>

            <ProductSearchBar searchParams={rawSearchParams} />
          </section>

          <ListProductCtaBanner isAuthenticated={isAuthenticated} />

          <ProductCategoryFilter categories={categories} selectedSlug={categorySlug} query={query} />

          <Suspense
            key={`${categorySlug ?? ""}:${query ?? ""}`}
            fallback={<ProductGridSkeleton />}
          >
            <ProductResults
              categoryId={selectedCategory?.id}
              query={query}
              isAuthenticated={isAuthenticated}
              categories={categories}
            />
          </Suspense>
        </Container>
      </main>
    </>
  );
}

/**
 * The only part of `/products` that depends on the (slower, filter-
 * dependent) product search — isolated so its own Suspense boundary can
 * resolve independently of the page shell around it. Never fetches
 * anything the shell already has (categories, auth) a second time.
 */
async function ProductResults({
  categoryId,
  query,
  isAuthenticated,
  categories,
}: {
  categoryId?: string;
  query?: string;
  isAuthenticated: boolean;
  categories: ProductCategory[];
}) {
  let products: ReturnType<typeof productToCardView>[] | null = null;
  try {
    const results = await searchPublishedProducts({ categoryId, query }, categories);
    products = results.map(productToCardView);
  } catch (error) {
    console.error("ProductsPage: failed to load published products", error);
  }

  if (products === null) {
    return (
      <div className="rounded-xl border border-dashed border-destructive/40 bg-destructive/5 py-16 text-center text-muted-foreground">
        We couldn&apos;t load products right now. Please try again shortly.
      </div>
    );
  }

  return <ProductGrid products={products} isAuthenticated={isAuthenticated} />;
}
