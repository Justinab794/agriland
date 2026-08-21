import type { Metadata } from "next";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ActiveFilterChips } from "@/components/listings/active-filter-chips";
import { FilterSidebar } from "@/components/listings/filter-sidebar";
import { ListingGrid } from "@/components/listings/listing-grid";
import { MobileFilterSheet } from "@/components/listings/mobile-filter-sheet";
import { ResumePendingAction } from "@/components/listings/resume-pending-action";
import { SortSelect } from "@/components/listings/sort-select";
import { realListingToCardView, type ListingCardView } from "@/lib/listings/card-view";
import { getAvailableStates, searchPublishedListings } from "@/lib/listings/queries";
import { parseListingSearchParams } from "@/lib/listings/query-params";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Browse Agricultural Land",
};

export default async function ListingsPage({
  searchParams,
}: PageProps<"/listings">) {
  const rawSearchParams = await searchParams;
  const { filters, sort } = parseListingSearchParams(rawSearchParams);

  const user = await getAuthUser();
  const isAuthenticated = Boolean(user);

  let states: string[] = [];
  let listings: ListingCardView[] = [];
  let loadError = false;

  try {
    const [fetchedStates, published] = await Promise.all([
      getAvailableStates(),
      searchPublishedListings(filters, sort),
    ]);
    states = fetchedStates;
    listings = published.map(realListingToCardView);
  } catch (error) {
    console.error("ListingsPage: failed to load published listings", error);
    loadError = true;
  }

  return (
    <>
      <SiteHeader />
      <Suspense fallback={null}>
        <ResumePendingAction />
      </Suspense>
      <main className="flex-1 py-8 sm:py-10">
        <Container className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Agricultural Land Across India
            </h1>
            <p className="text-muted-foreground">
              {loadError
                ? "Listings are temporarily unavailable"
                : `${listings.length} listing${listings.length === 1 ? "" : "s"} found`}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <MobileFilterSheet states={states} filters={filters} sort={sort} />
              <ActiveFilterChips filters={filters} searchParams={rawSearchParams} />
            </div>
            <Suspense fallback={null}>
              <SortSelect sort={sort} />
            </Suspense>
          </div>

          <div className="flex flex-col gap-6 lg:flex-row">
            <FilterSidebar states={states} filters={filters} sort={sort} />
            <div className="flex-1">
              {loadError ? (
                <div className="rounded-xl border border-dashed border-destructive/40 bg-destructive/5 py-16 text-center text-muted-foreground">
                  We couldn&apos;t load listings right now. Please try again shortly.
                </div>
              ) : (
                <ListingGrid listings={listings} isAuthenticated={isAuthenticated} />
              )}
            </div>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
