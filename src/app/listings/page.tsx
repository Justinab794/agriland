import type { Metadata } from "next";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { ActiveFilterChips } from "@/components/listings/active-filter-chips";
import { ListingGrid } from "@/components/listings/listing-grid";
import { ListingsSearchBar } from "@/components/listings/listings-search-bar";
import { LandTypeQuickFilter, StateQuickFilter } from "@/components/listings/listings-quick-filters";
import { MobileFilterSheet } from "@/components/listings/mobile-filter-sheet";
import { ResumePendingAction } from "@/components/listings/resume-pending-action";
import { SortSelect } from "@/components/listings/sort-select";
import { INDIA_STATES, INDIA_UNION_TERRITORIES } from "@/lib/geography/india";
import { realListingToCardView, type ListingCardView } from "@/lib/listings/card-view";
import { searchPublishedListings } from "@/lib/listings/queries";
import { parseListingSearchParams } from "@/lib/listings/query-params";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Browse Agricultural Land",
};

/** Real, sourced from the canonical geography list (src/lib/geography/india.ts) — never a hardcoded/fabricated number. */
const TOTAL_INDIA_REGIONS = INDIA_STATES.length + INDIA_UNION_TERRITORIES.length;

/** One tile in the compact marketplace stats strip below the header. Page-local — not worth a shared component for four static tiles used in exactly one place. */
function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-0.5 rounded-lg border border-border/70 bg-card px-2 py-2 text-center sm:py-2.5">
      <span className="text-base font-bold text-primary sm:text-lg">{value}</span>
      <span className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase sm:text-[11px]">
        {label}
      </span>
    </div>
  );
}

/**
 * `/listings` — visual redesign batch. All existing functionality below is
 * unchanged: `parseListingSearchParams`/`searchPublishedListings` (real
 * Supabase data, search, state/district filtering via the canonical India
 * geography, size/price/feature filters, sorting), `ActiveFilterChips`,
 * `MobileFilterSheet`'s `FilterFields` (deal type, land type, state, size,
 * price, features), `ListingsSearchBar`'s `q` param, `SortSelect`, and
 * `ListingGrid`'s favorite/navigation/empty-state behavior — only how
 * they're arranged and styled changed.
 *
 * The one structural change: the persistent desktop `FilterSidebar` is no
 * longer rendered here (the component file itself is untouched, just
 * unused by this page) in favor of a single compact horizontal controls
 * row — Filters button, quick State/Land type selects, Sort — visible at
 * every breakpoint, matching this batch's "marketplace controls bar"
 * direction rather than a dashboard-style sidebar. `MobileFilterSheet`
 * still opens the exact same full `FilterFields` form for anything not in
 * the quick row (size, price, land features); nothing that form could do
 * before is now unreachable.
 */
export default async function ListingsPage({
  searchParams,
}: PageProps<"/listings">) {
  const rawSearchParams = await searchParams;
  const { filters, sort } = parseListingSearchParams(rawSearchParams);

  const user = await getAuthUser();
  const isAuthenticated = Boolean(user);

  let listings: ListingCardView[] = [];
  let loadError = false;

  try {
    const published = await searchPublishedListings(filters, sort);
    listings = published.map(realListingToCardView);
  } catch (error) {
    console.error("ListingsPage: failed to load published listings", error);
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
                Agricultural Land Across India
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Discover agricultural properties for sale, rent and lease across India.
              </p>
            </div>

            <ListingsSearchBar searchParams={rawSearchParams} />

            {!loadError && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
                <StatTile value={String(listings.length)} label="Listings" />
                <StatTile value={String(TOTAL_INDIA_REGIONS)} label="States & UTs" />
                <StatTile value="100%" label="Agri Focused" />
                <StatTile value="Direct" label="Owner Contact" />
              </div>
            )}
          </section>

          <div className="flex flex-wrap items-center gap-2">
            <MobileFilterSheet filters={filters} sort={sort} />
            <Suspense fallback={null}>
              <StateQuickFilter state={filters.state} />
            </Suspense>
            <Suspense fallback={null}>
              <LandTypeQuickFilter landType={filters.landType} />
            </Suspense>
            <div className="ml-auto">
              <Suspense fallback={null}>
                <SortSelect sort={sort} />
              </Suspense>
            </div>
          </div>

          <ActiveFilterChips filters={filters} searchParams={rawSearchParams} />

          {loadError ? (
            <div className="rounded-xl border border-dashed border-destructive/40 bg-destructive/5 py-16 text-center text-muted-foreground">
              We couldn&apos;t load listings right now. Please try again shortly.
            </div>
          ) : (
            <ListingGrid listings={listings} isAuthenticated={isAuthenticated} variant="marketplace" />
          )}
        </Container>
      </main>
    </>
  );
}
