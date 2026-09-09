import {
  formatLocationRecord,
  formatLocationShort,
  formatPostedDate,
  formatPrice,
  formatPriceFull,
  formatPriceRecord,
  formatPriceRecordFull,
  formatSize,
} from "@/lib/listings/format";
import type { ListingRecordWithImages } from "@/lib/listings/queries";
import type { DealType, LandType, Listing } from "@/lib/listings/types";

/**
 * What `ListingCard` / `ListingGrid` actually render — deliberately not
 * `Listing` (mock) or `ListingRecord` (real) directly, since those two
 * shapes disagree on things a card doesn't need to know about (`slug` vs
 * `id`-based routing, embedded `images[]` vs a joined `listing_images`
 * table). Both `mockListingToCardView` and `realListingToCardView` below
 * produce this same shape, so the card component itself never branches on
 * which data source a listing came from.
 *
 * `landType`/`postedLabel` (visual redesign batch, `/listings` only) are
 * additive — both mappers already had this data available (`Listing`,
 * the mock type, has always had `landType`/`postedAt`; `ListingRecord`
 * has always had `landType`/`createdAt`), it just wasn't surfaced on the
 * card view before. No new data is invented; every existing consumer of
 * `ListingCardView` (the default `ListingCard`, the homepage carousel's
 * `ListingCardCompact`, `/listings/[slug]`'s related-listings section)
 * keeps working unchanged since these are new, optional-to-use fields, not
 * a change to any existing one.
 *
 * `priceFullLabel` (price-format polish batch) is the same kind of
 * addition: a full, unabbreviated (no Lakh/Crore) price string, computed
 * alongside the existing `priceLabel` via `formatPriceFull`/
 * `formatPriceRecordFull` rather than replacing it. Only the `/listings`
 * marketplace card (`ListingCardMarketplace`) reads this field —
 * `priceLabel` itself is untouched, so every other `priceLabel` consumer
 * (`ListingCard`, `ListingCardCompact`, Similar Properties, homepage,
 * Saved Listings) keeps showing the existing compact format unchanged.
 */
export interface ListingCardView {
  id: string;
  href: string;
  /** Opaque key for the bookmark store — a mock listing's slug, or a real listing's id. */
  bookmarkKey: string;
  title: string;
  description: string;
  dealType: DealType;
  landType: LandType;
  priceLabel: string;
  /** Full, unabbreviated price (e.g. "₹8,50,000") — `/listings` marketplace card only, see above. */
  priceFullLabel: string;
  locationLabel: string;
  sizeLabel: string;
  /** Pre-formatted absolute "listed on" date, e.g. "24 Aug 2026" — see `formatPostedDate`. */
  postedLabel: string;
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
    landType: listing.landType,
    priceLabel: formatPrice(listing),
    priceFullLabel: formatPriceFull(listing),
    locationLabel: formatLocationShort(listing.location),
    sizeLabel: formatSize(listing.sizeAcres),
    postedLabel: formatPostedDate(listing.postedAt),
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
    landType: listing.landType,
    priceLabel: formatPriceRecord(listing),
    priceFullLabel: formatPriceRecordFull(listing),
    locationLabel: formatLocationRecord(listing),
    sizeLabel: formatSize(listing.acreage),
    postedLabel: formatPostedDate(listing.createdAt),
    coverImage: listing.images[0]?.imageUrl ?? null,
  };
}
