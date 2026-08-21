import { Droplets, MapPin, Milestone, Zap } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ImageGallery } from "@/components/listings/image-gallery";
import { ListingCard } from "@/components/listings/listing-card";
import { ListingDetailActions } from "@/components/listings/listing-detail-actions";
import { Badge } from "@/components/ui/badge";
import { mockListingToCardView } from "@/lib/listings/card-view";
import {
  DEAL_TYPE_LABEL,
  formatLocationFull,
  formatPrice,
  formatSize,
  LAND_TYPE_LABEL,
} from "@/lib/listings/format";
import { getListingBySlug, getRelatedListings } from "@/lib/listings/queries";
import { getAuthUser } from "@/lib/supabase/auth";
import { cn } from "@/lib/utils";

export async function generateMetadata({
  params,
}: PageProps<"/listings/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);
  return { title: listing ? listing.title : "Listing not found" };
}

export default async function ListingDetailPage({
  params,
}: PageProps<"/listings/[slug]">) {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);
  if (!listing) {
    notFound();
  }

  const [user, related] = await Promise.all([
    getAuthUser(),
    getRelatedListings(listing),
  ]);
  const isAuthenticated = Boolean(user);

  const features = [
    {
      key: "water",
      label: "Water availability",
      available: listing.features.waterAvailability,
      icon: Droplets,
    },
    {
      key: "road",
      label: "Road access",
      available: listing.features.roadAccess,
      icon: Milestone,
    },
    {
      key: "electricity",
      label: "Electricity",
      available: listing.features.electricity,
      icon: Zap,
    },
  ];

  return (
    <>
      <SiteHeader />
      <main className="flex-1 pb-24 lg:pb-12">
        <Container className="py-8">
          <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
            <div className="flex flex-col gap-6">
              <ImageGallery images={listing.images} title={listing.title} />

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
                  {formatLocationFull(listing.location)}
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <span className="text-lg font-semibold text-foreground">
                    {formatPrice(listing)}
                  </span>
                  <span className="text-muted-foreground">{formatSize(listing.sizeAcres)}</span>
                </div>
              </div>

              <div className="border-t border-border/80 pt-6">
                <h2 className="mb-2 font-semibold text-foreground">Description</h2>
                <p className="text-muted-foreground">{listing.description}</p>
              </div>

              <div className="border-t border-border/80 pt-6">
                <h2 className="mb-3 font-semibold text-foreground">Land features</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {features.map(({ key, label, available, icon: Icon }) => (
                    <div
                      key={key}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                        available
                          ? "border-border text-foreground"
                          : "border-border/60 text-muted-foreground/70",
                      )}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      {label}
                      {!available && <span className="text-xs">(not available)</span>}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:sticky lg:top-24 lg:self-start">
              <Suspense fallback={null}>
                <ListingDetailActions
                  slug={listing.slug}
                  owner={listing.owner}
                  isAuthenticated={isAuthenticated}
                />
              </Suspense>
            </div>
          </div>

          {related.length > 0 && (
            <div className="mt-14 border-t border-border/80 pt-10">
              <h2 className="mb-6 text-xl font-semibold tracking-tight text-foreground">
                More land in {listing.location.state}
              </h2>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((item) => (
                  <ListingCard
                    key={item.id}
                    listing={mockListingToCardView(item)}
                    isAuthenticated={isAuthenticated}
                  />
                ))}
              </div>
            </div>
          )}
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
