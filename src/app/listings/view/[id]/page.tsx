import { ClipboardList, Home, MapPin, Sprout } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { BookmarkButton } from "@/components/listings/bookmark-button";
import { ContactOwnerPanel } from "@/components/listings/contact-owner-panel";
import { ImageGallery } from "@/components/listings/image-gallery";
import { MessageOwnerButton } from "@/components/listings/message-owner-button";
import { ReportListingDialog } from "@/components/listings/report-listing-dialog";
import { ReportOwnerDialog } from "@/components/listings/report-owner-dialog";
import { ShareListingButton } from "@/components/listings/share-listing-button";
import { SimilarProperties } from "@/components/listings/similar-properties";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DEAL_TYPE_LABEL,
  DOCUMENT_STATUS_LABEL,
  formatLocationRecord,
  formatPostedDate,
  formatPriceRecord,
  formatSize,
  LAND_TYPE_LABEL,
  TERRAIN_LABEL,
  WATER_SOURCE_LABEL,
} from "@/lib/listings/format";
import { getListingById, getListingImages } from "@/lib/listings/queries";
import type { ListingRecord, ListingStatus } from "@/lib/listings/types";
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

/** Compact property facts — only ever built from fields every listing already has. */
function buildOverviewItems(listing: ListingRecord): { label: string; value: string }[] {
  return [
    { label: "Land Type", value: LAND_TYPE_LABEL[listing.landType] },
    { label: "Deal Type", value: DEAL_TYPE_LABEL[listing.dealType] },
    { label: "Area", value: formatSize(listing.acreage) },
    { label: "Price", value: formatPriceRecord(listing) },
    { label: "Listed", value: formatPostedDate(listing.createdAt) },
  ];
}

/**
 * Google Maps' plain search deep-link — no API key, no SDK, just a URL
 * (see https://developers.google.com/maps/documentation/urls/get-started).
 * Prefers real coordinates when the listing has them; otherwise falls back
 * to the same location text already shown on the page, URL-encoded so
 * commas/spaces/Indian place names round-trip safely.
 */
function buildMapUrl(
  listing: Pick<ListingRecord, "latitude" | "longitude">,
  locationText: string,
): string {
  if (listing.latitude !== null && listing.longitude !== null) {
    return `https://www.google.com/maps/search/?api=1&query=${listing.latitude},${listing.longitude}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationText)}`;
}

/**
 * Agricultural attributes (Phase 4B/Batch 4) — every field is optional, so
 * each is only pushed onto the list when the seller actually set it. A
 * listing with none of these set renders no rows at all, and the caller
 * omits the whole section rather than showing an empty card (see
 * `docs/PRODUCT.md`'s "Not specified" input-only convention — that wording
 * belongs to the List Your Land form, not this public-facing page).
 * `document_status` treats the DB's own "not_specified" enum member the
 * same as `null` here, since neither means the seller actually chose one.
 */
function buildAgriculturalItems(listing: ListingRecord): { label: string; value: string }[] {
  const items: { label: string; value: string }[] = [];

  if (listing.cropType) items.push({ label: "Crop / Plantation", value: listing.cropType });
  if (listing.waterSource) {
    items.push({ label: "Water Source", value: WATER_SOURCE_LABEL[listing.waterSource] });
  }
  if (listing.electricityAvailable !== null) {
    items.push({
      label: "Electricity",
      value: listing.electricityAvailable ? "Available" : "Not available",
    });
  }
  if (listing.roadAccess !== null) {
    items.push({ label: "Road Access", value: listing.roadAccess ? "Yes" : "No" });
  }
  if (listing.terrain) items.push({ label: "Terrain", value: TERRAIN_LABEL[listing.terrain] });
  if (listing.hasStructures !== null) {
    items.push({ label: "Existing Structures", value: listing.hasStructures ? "Yes" : "No" });
  }
  if (listing.structuresNote) items.push({ label: "Structures", value: listing.structuresNote });
  if (listing.documentStatus && listing.documentStatus !== "not_specified") {
    items.push({ label: "Land Documents", value: DOCUMENT_STATUS_LABEL[listing.documentStatus] });
  }

  return items;
}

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
 * Batch 4 (Phase 4B) redesigns the presentation and adds the agricultural
 * details section above — it still shows only what a real listing actually
 * has, and every query below is unchanged from before this batch.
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

  const overviewItems = buildOverviewItems(listing);
  const agriculturalItems = buildAgriculturalItems(listing);
  const showDocumentDisclaimer =
    listing.documentStatus !== null && listing.documentStatus !== "not_specified";
  const locationText = formatLocationRecord(listing);
  const mapUrl = buildMapUrl(listing, locationText);
  const shareText = `${listing.title} — ${formatPriceRecord(listing)}, ${locationText}`;

  return (
    <>
      <main className={cn("flex-1 py-6 sm:py-10", !isOwner && "pb-24 lg:pb-10")}>
        <Container className="flex flex-col gap-5">
          {isOwner && (
            <div className="flex items-center justify-between rounded-xl border border-border/80 bg-muted/50 px-4 py-3">
              <span className="text-sm font-medium text-foreground">This is your listing</span>
              <Badge variant="secondary">{STATUS_LABEL[listing.status]}</Badge>
            </div>
          )}

          <ImageGallery images={images.map((image) => image.imageUrl)} title={listing.title} />

          <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{DEAL_TYPE_LABEL[listing.dealType]}</Badge>
                  <Badge variant="secondary">{LAND_TYPE_LABEL[listing.landType]}</Badge>
                </div>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  {listing.title}
                </h1>
                <p className="flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="size-4 shrink-0" aria-hidden="true" />
                  {locationText}
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className="text-2xl font-bold text-foreground">
                    {formatPriceRecord(listing)}
                  </span>
                  <span className="text-muted-foreground">{formatSize(listing.acreage)}</span>
                </div>
              </div>

              <Card>
                <CardContent className="flex flex-col gap-4">
                  <h2 className="font-semibold text-foreground">Property Overview</h2>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                    {overviewItems.map((item) => (
                      <div key={item.label} className="flex flex-col gap-0.5">
                        <span className="text-xs text-muted-foreground">{item.label}</span>
                        <span className="text-sm font-medium text-foreground">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {agriculturalItems.length > 0 && (
                <Card>
                  <CardContent className="flex flex-col gap-1">
                    <h2 className="mb-3 flex items-center gap-2 font-semibold text-foreground">
                      <Sprout className="size-4 text-primary" aria-hidden="true" />
                      Land &amp; Agricultural Details
                    </h2>
                    <dl className="flex flex-col divide-y divide-border/60">
                      {agriculturalItems.map((item) => (
                        <div
                          key={item.label}
                          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <dt className="text-sm text-muted-foreground">{item.label}</dt>
                          <dd className="text-right text-sm font-medium text-foreground">
                            {item.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    {showDocumentDisclaimer && (
                      <p className="mt-3 border-t border-border/60 pt-3 text-xs text-muted-foreground">
                        Seller-declared information. AgriLand does not verify land documents.
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardContent className="flex flex-col gap-2">
                  <h2 className="font-semibold text-foreground">Description</h2>
                  <p className="whitespace-pre-line text-muted-foreground">
                    {listing.description}
                  </p>
                </CardContent>
              </Card>

              {locationText && (
                <Card>
                  <CardContent className="flex flex-col gap-3">
                    <h2 className="font-semibold text-foreground">Location</h2>
                    <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                      {locationText}
                    </p>
                    <a
                      href={mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="View this location on map (opens in a new tab)"
                      className={cn(buttonVariants({ variant: "outline" }), "w-fit gap-1.5")}
                    >
                      <MapPin className="size-4" aria-hidden="true" />
                      View on Map
                    </a>
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="flex flex-col gap-4 lg:sticky lg:top-24">
              {!isOwner && (
                <>
                  <ContactOwnerPanel
                    listingId={listing.id}
                    isAuthenticated={isAuthenticated}
                    ownerDisplayName={ownerDisplayName}
                  />
                  {/* Desktop-only, same reasoning as ContactOwnerPanel's
                      internal button row above: on mobile, Share already
                      lives in the fixed sticky bar. */}
                  <div className="hidden lg:block">
                    <ShareListingButton title={listing.title} shareText={shareText} />
                  </div>
                </>
              )}

              {isOwner && (
                <Card>
                  <CardContent className="flex flex-col gap-3">
                    <h2 className="font-semibold text-foreground">Your Listing</h2>
                    <div className="flex flex-col gap-2">
                      <ShareListingButton title={listing.title} shareText={shareText} />
                      <Link
                        href="/"
                        className={cn(buttonVariants({ variant: "outline" }), "w-full gap-1.5")}
                      >
                        <Home className="size-4" aria-hidden="true" />
                        Back to Marketplace
                      </Link>
                      <Link
                        href="/account"
                        className={cn(buttonVariants({ variant: "default" }), "w-full gap-1.5")}
                      >
                        <ClipboardList className="size-4" aria-hidden="true" />
                        My Listings
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {!isOwner && (
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <ReportListingDialog listingId={listing.id} isAuthenticated={isAuthenticated} />
              <ReportOwnerDialog ownerId={listing.ownerId} isAuthenticated={isAuthenticated} />
            </div>
          )}

          <Suspense fallback={null}>
            <SimilarProperties
              currentListingId={listing.id}
              district={listing.district}
              state={listing.state}
              dealType={listing.dealType}
              landType={listing.landType}
              isAuthenticated={isAuthenticated}
            />
          </Suspense>
        </Container>
      </main>

      {/* Mobile sticky action bar — non-owner only. Suppresses the global
          MobileBottomNav on this route (see mobile-bottom-nav.tsx) instead
          of stacking on top of it, the same treatment /listings/[slug]
          already uses for its own sticky bar. Bookmark and Share are safe
          to render a second time here (neither carries the page's single
          `ResumePendingAction` instance, which stays inside
          `ContactOwnerPanel` above — see MessageOwnerButton's own doc
          comment on why it deliberately avoids that too), so this bar and
          the seller panel above never fight over the same auth-resume
          state. */}
      {!isOwner && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-border/80 bg-background/95 p-3 [padding-bottom:calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm lg:hidden">
          <BookmarkButton slug={listing.id} isAuthenticated={isAuthenticated} size="icon" />
          <ShareListingButton title={listing.title} shareText={shareText} />
          <div className="flex-1">
            <MessageOwnerButton
              listingId={listing.id}
              isAuthenticated={isAuthenticated}
              variant="default"
            />
          </div>
        </div>
      )}
    </>
  );
}
