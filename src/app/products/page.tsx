import type { Metadata } from "next";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { ResumePendingAction } from "@/components/listings/resume-pending-action";
import { ListProductCtaBanner } from "@/components/products/list-product-cta-banner";
import { ProductCategoryFilter } from "@/components/products/product-category-filter";
import { ProductGrid } from "@/components/products/product-grid";
import { ProductSearchBar } from "@/components/products/product-search-bar";
import { productToCardView } from "@/lib/products/card-view";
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
 */
export default async function ProductsPage({
  searchParams,
}: PageProps<"/products">) {
  const rawSearchParams = await searchParams;
  const { categorySlug, query } = parseProductSearchParams(rawSearchParams);

  const user = await getAuthUser();
  const isAuthenticated = Boolean(user);

  let categories: Awaited<ReturnType<typeof getActiveProductCategories>> = [];
  let products: ReturnType<typeof productToCardView>[] = [];
  let loadError = false;

  try {
    categories = await getActiveProductCategories();
    const selectedCategory = categorySlug
      ? categories.find((category) => category.slug === categorySlug)
      : undefined;
    const results = await searchPublishedProducts({
      categoryId: selectedCategory?.id,
      query,
    });
    products = results.map(productToCardView);
  } catch (error) {
    console.error("ProductsPage: failed to load published products", error);
    loadError = true;
  }

  return (
    <>
      <Suspense fallback={null}>
        <ResumePendingAction />
      </Suspense>
      <main className="flex-1 py-4 sm:py-6">
        <Container className="flex flex-col gap-4 sm:gap-5">
          <section className="flex flex-col gap-3 rounded-2xl bg-primary/5 p-3.5 ring-1 ring-primary/10 sm:gap-4 sm:p-5">
            <div className="flex flex-col gap-1">
              <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
                Agricultural Products
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Seeds, fertilizers, tools, and more from vendors across India.
              </p>
            </div>

            <ProductSearchBar searchParams={rawSearchParams} />
          </section>

          <ListProductCtaBanner isAuthenticated={isAuthenticated} />

          {!loadError && (
            <ProductCategoryFilter categories={categories} selectedSlug={categorySlug} query={query} />
          )}

          {loadError ? (
            <div className="rounded-xl border border-dashed border-destructive/40 bg-destructive/5 py-16 text-center text-muted-foreground">
              We couldn&apos;t load products right now. Please try again shortly.
            </div>
          ) : (
            <ProductGrid products={products} isAuthenticated={isAuthenticated} />
          )}
        </Container>
      </main>
    </>
  );
}
