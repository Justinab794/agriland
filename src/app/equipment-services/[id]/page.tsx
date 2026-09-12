import { Calendar, Gauge, ListChecks, MapPin, PenLine, Store, Tag, Wrench } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Container } from "@/components/layout/container";
import { MessageOwnerButton } from "@/components/equipment-services/message-owner-button";
import { ReportEquipmentServiceDialog } from "@/components/equipment-services/report-equipment-service-dialog";
import { SaveEquipmentServiceButton } from "@/components/equipment-services/save-equipment-service-button";
import { ProductGallery } from "@/components/products/product-gallery";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  CONDITION_LABEL,
  formatEquipmentServicePrice,
  LISTING_TYPE_LABEL,
} from "@/lib/equipment-services/format";
import { getEquipmentServiceImages, getEquipmentServiceWithContext } from "@/lib/equipment-services/queries";
import { getAuthUser } from "@/lib/supabase/auth";
import { cn } from "@/lib/utils";
import { getVendorProfile } from "@/lib/vendors/queries";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = {
  title: "Equipment / Service",
};

/**
 * `/equipment-services/[id]` — public listing detail page, following the
 * same shape as `/products/[id]`: gallery (reuses `ProductGallery`
 * directly — it's already a generic, data-only gallery with no
 * product-specific logic, so building a third copy would be pure
 * duplication), key facts, description, then an owner/store panel.
 */
export default async function EquipmentServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    notFound();
  }

  const [listing, user] = await Promise.all([getEquipmentServiceWithContext(id), getAuthUser()]);
  if (!listing) {
    // Either it doesn't exist, or RLS hid it (unpublished and not the owner).
    notFound();
  }

  const [images, vendorProfile] = await Promise.all([
    getEquipmentServiceImages(listing.id),
    getVendorProfile(listing.ownerId).catch((error: unknown) => {
      console.error("EquipmentServiceDetailPage: failed to load vendor profile", error);
      return null;
    }),
  ]);

  const isOwner = user?.id === listing.ownerId;
  const isAuthenticated = Boolean(user);

  const infoPills: { icon: typeof Tag; label: string }[] = [
    { icon: Tag, label: listing.categoryName },
    { icon: Wrench, label: LISTING_TYPE_LABEL[listing.listingType] },
  ];
  if (listing.brand) infoPills.push({ icon: Gauge, label: listing.brand });
  if (listing.year !== null) infoPills.push({ icon: Calendar, label: String(listing.year) });
  if (listing.condition) infoPills.push({ icon: Tag, label: CONDITION_LABEL[listing.condition] });
  if (listing.locationNote) infoPills.push({ icon: MapPin, label: listing.locationNote });

  return (
    <>
      <main className="flex-1 py-4 sm:py-8">
        <Container className="flex flex-col gap-4 sm:gap-5">
          {isOwner && (
            <div className="flex items-center justify-between rounded-xl border border-border/80 bg-muted/50 px-4 py-3">
              <span className="text-sm font-medium text-foreground">This is your listing</span>
              <Badge variant="secondary">{listing.status === "published" ? "Published" : listing.status}</Badge>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
            <div className="flex flex-col gap-5">
              <ProductGallery images={images.map((image) => image.imageUrl)} title={listing.title} />

              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge>{listing.categoryName}</Badge>
                  <Badge variant="secondary">{LISTING_TYPE_LABEL[listing.listingType]}</Badge>
                  {listing.condition && <Badge variant="secondary">{CONDITION_LABEL[listing.condition]}</Badge>}
                </div>
                <h1 className="text-xl leading-snug font-semibold tracking-tight text-balance text-foreground sm:text-2xl">
                  {listing.title}
                </h1>
                {listing.model && <p className="text-sm text-muted-foreground">{listing.model}</p>}
                <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-2xl font-bold text-foreground">
                    {formatEquipmentServicePrice(listing)}
                  </span>
                  {listing.unitLabel && (
                    <span className="text-sm text-muted-foreground">{listing.unitLabel}</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {infoPills.map(({ icon: Icon, label }, index) => (
                  <div
                    key={`${label}-${index}`}
                    className="flex items-center gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-2"
                  >
                    <Icon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="truncate text-xs font-medium text-foreground">{label}</span>
                  </div>
                ))}
              </div>

              <Card>
                <CardContent className="flex flex-col gap-2">
                  <h2 className="font-semibold text-foreground">Description</h2>
                  <p className="whitespace-pre-line text-muted-foreground">{listing.description}</p>
                </CardContent>
              </Card>
            </div>

            <div className="flex flex-col gap-4 lg:sticky lg:top-24">
              {!isOwner && (
                <Card>
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Store className="size-4.5" aria-hidden="true" />
                      </span>
                      <div className="flex min-w-0 flex-col">
                        <h2 className="truncate font-semibold text-foreground">
                          {vendorProfile?.businessName ?? listing.ownerName ?? "AgriLand seller"}
                        </h2>
                        <p className="text-xs text-muted-foreground">Seller on AgriLand</p>
                      </div>
                    </div>
                    {vendorProfile?.businessDescription && (
                      <p className="text-sm text-muted-foreground">{vendorProfile.businessDescription}</p>
                    )}
                    {vendorProfile?.storeAddress && (
                      <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
                        <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        {vendorProfile.storeAddress}
                      </p>
                    )}
                    {vendorProfile?.gstin && (
                      <p className="text-xs text-muted-foreground">GSTIN: {vendorProfile.gstin}</p>
                    )}
                    <div className="flex flex-col gap-2 border-t border-border/70 pt-3 sm:flex-row">
                      <div className="flex-1">
                        <MessageOwnerButton listingId={listing.id} isAuthenticated={isAuthenticated} />
                      </div>
                      <SaveEquipmentServiceButton
                        listingId={listing.id}
                        isAuthenticated={isAuthenticated}
                        size="icon-lg"
                      />
                    </div>
                  </CardContent>
                </Card>
              )}

              {isOwner && (
                <Card>
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <PenLine className="size-4.5" aria-hidden="true" />
                      </span>
                      <div className="flex min-w-0 flex-col">
                        <h2 className="font-semibold text-foreground">Your Listing</h2>
                        <p className="text-xs text-muted-foreground">
                          {listing.status === "published"
                            ? "You are viewing your published listing."
                            : `Status: ${listing.status}.`}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 border-t border-border/70 pt-3 sm:flex-row">
                      <Link
                        href={`/my-listings/equipment-services/${listing.id}/edit`}
                        className={cn(buttonVariants({ variant: "default" }), "flex-1 gap-1.5")}
                      >
                        <PenLine className="size-4" aria-hidden="true" />
                        Edit Listing
                      </Link>
                      <Link
                        href="/my-listings?tab=equipment-services"
                        className={cn(buttonVariants({ variant: "outline" }), "flex-1 gap-1.5")}
                      >
                        <ListChecks className="size-4" aria-hidden="true" />
                        Manage Listings
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {!isOwner && (
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <ReportEquipmentServiceDialog
                equipmentServiceId={listing.id}
                isAuthenticated={isAuthenticated}
              />
            </div>
          )}
        </Container>
      </main>
    </>
  );
}
