import Link from "next/link";
import { Suspense } from "react";

import { HeroSection } from "@/components/home/hero-section";
import { ListYourLandBanner } from "@/components/home/list-your-land-banner";
import { MarketRatesSection } from "@/components/home/market-rates-section";
import { Container } from "@/components/layout/container";
import { ListingCarousel } from "@/components/listings/listing-carousel";
import { ResumePendingAction } from "@/components/listings/resume-pending-action";
import { WhyAgriLand } from "@/components/listings/why-agriland";
import { realListingToCardView, type ListingCardView } from "@/lib/listings/card-view";
import { searchPublishedListings } from "@/lib/listings/queries";
import { HOMEPAGE_COMMODITY_IDS } from "@/lib/market-prices/commodities";
import { getMarketPrices } from "@/lib/market-prices/service";
import type { MarketPriceFeedResult } from "@/lib/market-prices/types";
import { getAuthUser } from "@/lib/supabase/auth";

/**
 * Homepage — 2026 premium visual redesign. This file only changed which
 * visual sections compose the page and their framing; every data path is
 * exactly what it was before: `searchPublishedListings`/
 * `realListingToCardView` for real listings, `getMarketPrices` (scoped to
 * `HOMEPAGE_COMMODITY_IDS`, never the full catalogue) for real government
 * mandi prices, `getAuthUser` for the same bookmark/List-Your-Land gating.
 * `SiteHeader`/`MobileBottomNav` (rendered from the root layout, not here)
 * are completely untouched.
 */
export default async function Home() {
  const user = await getAuthUser();
  const isAuthenticated = Boolean(user);

  let listings: ListingCardView[] = [];
  let loadError = false;

  try {
    const published = await searchPublishedListings({}, "newest");
    listings = published.map(realListingToCardView);
  } catch (error) {
    console.error("Home: failed to load published listings", error);
    loadError = true;
  }

  const featuredListings = listings.slice(0, 6);

  // getMarketPrices() never throws (see its own doc comment) — no try/catch
  // needed here, unlike the listings fetch above. Only the homepage's
  // small featured set is fetched — never the full, much larger curated
  // catalogue (see getMarketPrices's own doc comment on why).
  const marketPricesResult: MarketPriceFeedResult = await getMarketPrices(HOMEPAGE_COMMODITY_IDS);

  return (
    <>
      <Suspense fallback={null}>
        <ResumePendingAction />
      </Suspense>
      <main className="flex-1">
        <HeroSection />

        <section className="bg-background py-5 sm:py-8">
          <Container className="flex flex-col gap-3 sm:gap-4">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold tracking-[0.15em] text-primary uppercase sm:text-xs">
                  Featured Listings
                </p>
                <Link href="/listings" className="text-xs font-semibold text-primary sm:text-sm">
                  View all →
                </Link>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-balance text-foreground sm:text-2xl">
                Explore <span className="text-primary">Agricultural Land</span>
              </h2>
              <p className="text-xs text-muted-foreground sm:text-sm">
                {listings.length} listing{listings.length === 1 ? "" : "s"} across India
              </p>
            </div>
            {loadError ? (
              <div className="rounded-xl border border-dashed border-destructive/40 bg-destructive/5 py-16 text-center text-muted-foreground">
                We couldn&apos;t load listings right now. Please try again shortly.
              </div>
            ) : (
              <ListingCarousel
                listings={featuredListings}
                isAuthenticated={isAuthenticated}
                emptyMessage="No listings yet — be the first to list your land."
              />
            )}
          </Container>
        </section>

        <section className="bg-background pb-5 sm:pb-8">
          <Container>
            <ListYourLandBanner isAuthenticated={isAuthenticated} />
          </Container>
        </section>

        <section className="border-t border-border/80 bg-primary/5 py-5 sm:py-8">
          <Container>
            <MarketRatesSection result={marketPricesResult} />
          </Container>
        </section>

        <section className="bg-background py-6 sm:py-10">
          <Container className="flex flex-col gap-3 sm:gap-4">
            <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-xl">
              Why Choose AgriLand?
            </h2>
            <WhyAgriLand />
          </Container>
        </section>
      </main>
    </>
  );
}
