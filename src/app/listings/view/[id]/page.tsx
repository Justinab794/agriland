import { MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ContactOwnerPanel } from "@/components/listings/contact-owner-panel";
import { ImageGallery } from "@/components/listings/image-gallery";
import { ReportListingDialog } from "@/components/listings/report-listing-dialog";
import { ReportOwnerDialog } from "@/components/listings/report-owner-dialog";
import { ShareListingButton } from "@/components/listings/share-listing-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  DEAL_TYPE_LABEL,
  formatLocationRecord,
  formatPriceRecord,
  formatSize,
  LAND_TYPE_LABEL,
} from "@/lib/listings/format";
import { getListingById, getListingImages } from "@/lib/listings/queries";
import type { ListingStatus } from "@/lib/listings/types";
import { getPublicDisplayName } from "@/lib/profiles/queries";
import { getAuthUser } from "@/lib/supabase/auth";
import { cn } from "@/lib/utils";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATUS_LABEL: Record<ListingStatus, string> = {
  draft: "Draft",
  pending: "Pending review",
  published: "Published",
  rejected: "Rejected",
  archived: "Archived",
};

export const metadata: Metadata = {
  title: "Listing",
};

/**
 * Real-listing detail view (Phase 2B) — deliberately a separate, simpler
 * page rather than an extension of /listings/[slug]. That route's rich
 * detail experience (water/road/electricity features) is built entirely
 * around data mock listings have and real listings don't: Phase 2A's schema
 * has no amenities columns (see docs/DATABASE.md). As of Phase 2E, owner
 * identity (via `public.profiles`) and Contact Owner (via
 * `public.enquiries`) are both real — see `ContactOwnerPanel`. As of
 * Phase 2F, non-owners can also report the listing or its owner for
 * reactive admin review — see `ReportListingDialog` / `ReportOwnerDialog`.
 * This page still shows only what a
 * real listing actually has.
 */
export default async function RealListingViewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    notFound();
  }

  const [listing, user] = await Promise.all([getListingById(id), getAuthUser()]);
  if (!listing) {
    // Either it doesn't exist, or RLS hid it (unpublished and not yours).
    notFound();
  }

  const images = await getListingImages(listing.id);
  const isOwner = user?.id === listing.ownerId;
  const isAuthenticated = Boolean(user);
  // Only needed to render ContactOwnerPanel, which itself only renders for
  // non-owners — skip the query entirely when the owner is viewing their
  // own listing. A lookup failure isn't distinguishable from "no display
  // name set" to a visitor either way, so it falls back to the same honest
  // "AgriLand member" label rather than crashing the whole listing page.
  let ownerDisplayName: string | null = null;
  if (!isOwner) {
    try {
      ownerDisplayName = await getPublicDisplayName(listing.ownerId);
    } catch (error) {
      console.error("RealListingViewPage: failed to load owner display name", error);
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="flex-1 py-8">
        <Container className="mx-auto flex max-w-3xl flex-col gap-6">
          {isOwner && (
            <div className="flex items-center justify-between rounded-lg border border-border/80 bg-muted/50 px-4 py-2.5 text-sm">
              <span className="text-muted-foreground">This is your listing.</span>
              <Badge variant="secondary">{STATUS_LABEL[listing.status]}</Badge>
            </div>
          )}

          <ImageGallery images={images.map((image) => image.imageUrl)} title={listing.title} />

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{DEAL_TYPE_LABEL[listing.dealType]}</Badge>
              <Badge variant="secondary">{LAND_TYPE_LABEL[listing.landType]}</Badge>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {listing.title}
            </h1>
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <MapPin className="size-4" aria-hidden="true" />
              {formatLocationRecord(listing)}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-lg font-semibold text-foreground">
                {formatPriceRecord(listing)}
              </span>
              <span className="text-muted-foreground">{formatSize(listing.acreage)}</span>
            </div>
          </div>

          <div className="border-t border-border/80 pt-6">
            <h2 className="mb-2 font-semibold text-foreground">Description</h2>
            <p className="whitespace-pre-line text-muted-foreground">{listing.description}</p>
          </div>

          {!isOwner && (
            <div className="border-t border-border/80 pt-6">
              <ContactOwnerPanel
                listingId={listing.id}
                isAuthenticated={isAuthenticated}
                ownerDisplayName={ownerDisplayName}
              />
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-border/80 pt-6 sm:flex-row">
            <ShareListingButton
              title={listing.title}
              shareText={`${listing.title} — ${formatPriceRecord(listing)}, ${formatLocationRecord(listing)}`}
            />
            <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "flex-1")}>
              Back to Marketplace
            </Link>
            {isOwner && (
              <Link
                href="/account"
                className={cn(buttonVariants({ variant: "ghost" }), "flex-1")}
              >
                My Listings
              </Link>
            )}
          </div>

          {!isOwner && (
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <ReportListingDialog listingId={listing.id} isAuthenticated={isAuthenticated} />
              <ReportOwnerDialog ownerId={listing.ownerId} isAuthenticated={isAuthenticated} />
            </div>
          )}
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
