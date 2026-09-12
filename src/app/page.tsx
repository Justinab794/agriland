import Link from "next/link";
import { Suspense } from "react";

import { CategoryShortcuts } from "@/components/home/category-shortcuts";
import { HomeSearchBar } from "@/components/home/home-search-bar";
import { MarketRatesSection } from "@/components/home/market-rates-section";
import { Container } from "@/components/layout/container";
import { ListingCarousel } from "@/components/listings/listing-carousel";
import { ListYourLandCta } from "@/components/listings/list-your-land-cta";
import { ResumePendingAction } from "@/components/listings/resume-pending-action";
import { WhyAgriLand } from "@/components/listings/why-agriland";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { realListingToCardView, type ListingCardView } from "@/lib/listings/card-view";
import { searchPublishedListings } from "@/lib/listings/queries";
import { HOMEPAGE_COMMODITY_IDS } from "@/lib/market-prices/commodities";
import { getMarketPrices } from "@/lib/market-prices/service";
import type { MarketPriceFeedResult } from "@/lib/market-prices/types";
import { getAuthUser } from "@/lib/supabase/auth";
import { cn } from "@/lib/utils";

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
        <section className="bg-primary/5 py-3 sm:py-6">
          <Container className="flex flex-col gap-3 sm:gap-5">
            <HomeSearchBar />
            <CategoryShortcuts />
          </Container>
        </section>

        <section className="py-4 sm:py-8">
          <Container className="flex flex-col gap-3 sm:gap-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
                  Explore Agricultural Land
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-base">
                  {listings.length} listing{listings.length === 1 ? "" : "s"} across India
                </p>
              </div>
              <Link href="/listings" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                View all
              </Link>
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

        <section className="border-t border-border/80 bg-primary/5 py-6 sm:py-10">
          <Container>
            <MarketRatesSection result={marketPricesResult} />
          </Container>
        </section>

        <section className="py-8 sm:py-12">
          <Container className="flex flex-col gap-4 sm:gap-6">
            <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
              Why AgriLand
            </h2>
            <WhyAgriLand />
          </Container>
        </section>

        <section className="border-t border-border/80 bg-primary/5 py-8 sm:py-12">
          <Container className="flex flex-col items-center gap-3 text-center sm:gap-4">
            <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
              Have agricultural land to sell, rent or lease?
            </h2>
            <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
              List your property on {siteConfig.name} and reach buyers and renters
              directly.
            </p>
            <ListYourLandCta isAuthenticated={isAuthenticated} size="lg" />
          </Container>
        </section>
      </main>
    </>
  );
}
