import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ListingGrid } from "@/components/listings/listing-grid";
import { ListYourLandCta } from "@/components/listings/list-your-land-cta";
import { PopularLandTypes } from "@/components/listings/popular-land-types";
import { PopularLocations } from "@/components/listings/popular-locations";
import { ResumePendingAction } from "@/components/listings/resume-pending-action";
import { SearchPanel } from "@/components/listings/search-panel";
import { WhyAgriLand } from "@/components/listings/why-agriland";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { realListingToCardView, type ListingCardView } from "@/lib/listings/card-view";
import { getAvailableStates, searchPublishedListings } from "@/lib/listings/queries";
import type { LandType } from "@/lib/listings/types";
import { getAuthUser } from "@/lib/supabase/auth";
import { cn } from "@/lib/utils";

const LAND_TYPES: LandType[] = ["agricultural", "farmland", "plantation", "orchard"];

export default async function Home() {
  const user = await getAuthUser();
  const isAuthenticated = Boolean(user);

  let states: string[] = [];
  let listings: ListingCardView[] = [];
  let loadError = false;

  try {
    const [fetchedStates, published] = await Promise.all([
      getAvailableStates(),
      searchPublishedListings({}, "newest"),
    ]);
    states = fetchedStates;
    listings = published.map(realListingToCardView);
  } catch (error) {
    console.error("Home: failed to load published listings", error);
    loadError = true;
  }

  const featuredListings = listings.slice(0, 6);

  return (
    <>
      <SiteHeader />
      <Suspense fallback={null}>
        <ResumePendingAction />
      </Suspense>
      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div className="absolute inset-0">
            <Image
              src="https://images.unsplash.com/photo-1560198927-b31ef30c5867?q=80&w=1920&auto=format&fit=crop"
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-foreground/75 via-foreground/55 to-background" />
          </div>

          <Container className="relative flex flex-col items-center gap-6 py-10 text-center sm:gap-8 sm:py-16 md:py-24">
            <div className="flex flex-col items-center gap-3 sm:gap-4">
              <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance text-background sm:text-4xl md:text-5xl">
                Find the Right Agricultural Land
              </h1>
              <p className="max-w-xl text-base text-balance text-background/90 sm:text-lg">
                Buy, rent or lease agricultural land directly from owners across India.
              </p>
            </div>

            <div className="w-full max-w-4xl">
              <SearchPanel states={states} />
            </div>
          </Container>
        </section>

        <section className="py-10 sm:py-14 md:py-16">
          <Container className="flex flex-col gap-4 sm:gap-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  Explore Agricultural Land
                </h2>
                <p className="mt-1 text-sm text-muted-foreground sm:text-base">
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
              <ListingGrid
                listings={featuredListings}
                isAuthenticated={isAuthenticated}
                emptyMessage="No listings yet — be the first to list your land."
              />
            )}
          </Container>
        </section>

        <section className="border-y border-border/80 py-10">
          <Container className="flex flex-col gap-4">
            <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
              Popular Locations
            </h2>
            <PopularLocations states={states} />
          </Container>
        </section>

        <section className="bg-muted/40 py-14 sm:py-16">
          <Container className="flex flex-col gap-6">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Popular Land Types
            </h2>
            <PopularLandTypes types={LAND_TYPES} />
          </Container>
        </section>

        <section className="py-14 sm:py-16">
          <Container className="flex flex-col gap-6">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Why AgriLand
            </h2>
            <WhyAgriLand />
          </Container>
        </section>

        <section className="border-t border-border/80 bg-primary/5 py-14 sm:py-16">
          <Container className="flex flex-col items-center gap-4 text-center">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Have agricultural land to sell, rent or lease?
            </h2>
            <p className="max-w-xl text-muted-foreground">
              List your property on {siteConfig.name} and reach buyers and renters
              directly.
            </p>
            <ListYourLandCta isAuthenticated={isAuthenticated} size="lg" />
          </Container>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
