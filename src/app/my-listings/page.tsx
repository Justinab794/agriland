import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ArchiveListingButton } from "@/components/listings/archive-listing-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatPriceRecord } from "@/lib/listings/format";
import { getListingsByOwner } from "@/lib/listings/queries";
import type { ListingStatus } from "@/lib/listings/types";
import { getAuthUser } from "@/lib/supabase/auth";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My Listings",
};

const STATUS_BADGE_VARIANT: Record<ListingStatus, "default" | "secondary" | "destructive"> = {
  draft: "secondary",
  pending: "secondary",
  published: "default",
  rejected: "destructive",
  archived: "secondary",
};

/**
 * Phase 3B-1: split out of `/account` into its own route — the foundation
 * for a future dedicated Messages page to sit alongside, rather than both
 * being crammed into one long account page. Protected the same way as
 * every other authenticated route (`/account`, `/saved`,
 * `/list-your-land`): `getAuthUser()` → redirect to `/login` if signed
 * out, enforced server-side, not by hiding the nav link.
 *
 * Reuses `getListingsByOwner()` completely unchanged — same query, same
 * RLS (`owner_id = auth.uid()`), same `ArchiveListingButton` mechanism.
 * This is a presentation move, not a new data-access path. Error handling
 * is intentionally unchanged from how this section behaved inside
 * `/account`: a `getListingsByOwner` failure still propagates and fails
 * the page, since My Listings is the page's entire purpose here, not one
 * optional section among several.
 */
export default async function MyListingsPage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  const myListings = await getListingsByOwner(user.id);

  return (
    <>
      <SiteHeader />
      <main className="flex-1 py-8 sm:py-10">
        <Container className="mx-auto flex max-w-md flex-col gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              My Listings
            </h1>
            <p className="mt-1 text-muted-foreground">Land you&apos;ve listed on AgriLand.</p>
          </div>

          <Card>
            <CardContent className="flex flex-col gap-3">
              {myListings.length === 0 ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    You haven&apos;t listed any land yet.
                  </p>
                  <Link
                    href="/list-your-land"
                    className={cn(buttonVariants({ variant: "default" }), "w-full")}
                  >
                    List Your Land
                  </Link>
                </>
              ) : (
                myListings.map((listing) => (
                  <div
                    key={listing.id}
                    className="flex items-center gap-2 rounded-lg border border-border/80 px-3 py-2.5"
                  >
                    <Link
                      href={`/listings/view/${listing.id}`}
                      className="flex min-w-0 flex-1 flex-col transition-colors hover:text-primary"
                    >
                      <span className="truncate text-sm font-medium text-foreground">
                        {listing.title}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatPriceRecord(listing)}
                      </span>
                    </Link>
                    <Badge variant={STATUS_BADGE_VARIANT[listing.status]} className="shrink-0">
                      {listing.status}
                    </Badge>
                    {listing.status !== "archived" && (
                      <ArchiveListingButton listingId={listing.id} />
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
