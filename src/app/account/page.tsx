import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ProfileForm } from "@/components/account/profile-form";
import { OwnerEnquiries } from "@/components/account/owner-enquiries";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ArchiveListingButton } from "@/components/listings/archive-listing-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatPriceRecord } from "@/lib/listings/format";
import { getEnquiriesForOwner, getListingsByOwner } from "@/lib/listings/queries";
import type { ListingStatus } from "@/lib/listings/types";
import { getProfile } from "@/lib/profiles/queries";
import { getAuthUser } from "@/lib/supabase/auth";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Account",
};

const STATUS_BADGE_VARIANT: Record<ListingStatus, "default" | "secondary" | "destructive"> = {
  draft: "secondary",
  pending: "secondary",
  published: "default",
  rejected: "destructive",
  archived: "secondary",
};

export default async function AccountPage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  const identifier = user.email ?? user.phone ?? "Unknown";
  const myListings = await getListingsByOwner(user.id);

  // A profile/enquiries lookup failure shouldn't take down the whole
  // account page (which already has real, working listing data to show) —
  // each degrades independently to its own empty state instead.
  let profile: Awaited<ReturnType<typeof getProfile>> = null;
  try {
    profile = await getProfile(user.id);
  } catch (error) {
    console.error("AccountPage: failed to load profile", error);
  }

  let enquiries: Awaited<ReturnType<typeof getEnquiriesForOwner>> = [];
  try {
    enquiries = await getEnquiriesForOwner(user.id);
  } catch (error) {
    console.error("AccountPage: failed to load enquiries", error);
  }

  return (
    <>
      <SiteHeader />
      <main className="flex-1 py-16">
        <Container className="mx-auto flex max-w-md flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Your account</CardTitle>
              <CardDescription>
                Manage your sign-in and public display name.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center justify-between rounded-lg border border-border/80 px-3 py-2.5">
                <span className="text-sm text-muted-foreground">
                  Signed in as
                </span>
                <span className="text-sm font-medium">{identifier}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border/80 px-3 py-2.5">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge variant="secondary">Authenticated</Badge>
              </div>
              <ProfileForm initialDisplayName={profile?.displayName ?? null} />
              <SignOutButton variant="outline" className="w-full" />
            </CardContent>
          </Card>

          <Card id="my-listings" className="scroll-mt-20">
            <CardHeader>
              <CardTitle className="text-xl">My Listings</CardTitle>
              <CardDescription>Land you&apos;ve listed on AgriLand.</CardDescription>
            </CardHeader>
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

          <Card id="enquiries" className="scroll-mt-20">
            <CardHeader>
              <CardTitle className="text-xl">Enquiries Received</CardTitle>
              <CardDescription>
                People who&apos;ve contacted you about your listings.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OwnerEnquiries enquiries={enquiries} />
            </CardContent>
          </Card>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
