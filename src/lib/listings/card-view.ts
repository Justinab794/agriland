import {
  formatLocationRecord,
  formatLocationShort,
  formatPrice,
  formatPriceRecord,
  formatSize,
} from "@/lib/listings/format";
import type { ListingRecordWithImages } from "@/lib/listings/queries";
import type { DealType, Listing } from "@/lib/listings/types";

/**
 * What `ListingCard` / `ListingGrid` actually render — deliberately not
 * `Listing` (mock) or `ListingRecord` (real) directly, since those two
 * shapes disagree on things a card doesn't need to know about (`slug` vs
 * `id`-based routing, embedded `images[]` vs a joined `listing_images`
 * table). Both `mockListingToCardView` and `realListingToCardView` below
 * produce this same shape, so the card component itself never branches on
 * which data source a listing came from.
 */
export interface ListingCardView {
  id: string;
  href: string;
  /** Opaque key for the bookmark store — a mock listing's slug, or a real listing's id. */
  bookmarkKey: string;
  title: string;
  description: string;
  dealType: DealType;
  priceLabel: string;
  locationLabel: string;
  sizeLabel: string;
  /** `null` renders the card's fallback placeholder instead of an <Image>. */
  coverImage: string | null;
}

export function mockListingToCardView(listing: Listing): ListingCardView {
  return {
    id: listing.id,
    href: `/listings/${listing.slug}`,
    bookmarkKey: listing.slug,
    title: listing.title,
    description: listing.description,
    dealType: listing.dealType,
    priceLabel: formatPrice(listing),
    locationLabel: formatLocationShort(listing.location),
    sizeLabel: formatSize(listing.sizeAcres),
    coverImage: listing.images[0] ?? null,
  };
}

export function realListingToCardView(listing: ListingRecordWithImages): ListingCardView {
  return {
    id: listing.id,
    href: `/listings/view/${listing.id}`,
    bookmarkKey: listing.id,
    title: listing.title,
    description: listing.description,
    dealType: listing.dealType,
    priceLabel: formatPriceRecord(listing),
    locationLabel: formatLocationRecord(listing),
    sizeLabel: formatSize(listing.acreage),
    coverImage: listing.images[0]?.imageUrl ?? null,
  };
}
