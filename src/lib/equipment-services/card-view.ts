import { formatEquipmentServicePrice } from "@/lib/equipment-services/format";
import type { EquipmentServiceWithContext } from "@/lib/equipment-services/queries";
import type { EquipmentServiceListingType, PricingType } from "@/lib/equipment-services/types";

/** What `EquipmentServiceCard`/`EquipmentServiceGrid` actually render — same "normalize away from the raw DB shape" reasoning as `ProductCardView`. */
export interface EquipmentServiceCardView {
  id: string;
  href: string;
  title: string;
  listingType: EquipmentServiceListingType;
  pricingType: PricingType;
  priceLabel: string;
  categoryName: string;
  locationNote: string | null;
  /** `null` renders the card's fallback placeholder instead of an `<Image>`. */
  coverImage: string | null;
  /** `null` if the owner has no display name at all — callers fall back to a generic label. */
  ownerName: string | null;
}

export function equipmentServiceToCardView(listing: EquipmentServiceWithContext): EquipmentServiceCardView {
  return {
    id: listing.id,
    href: `/equipment-services/${listing.id}`,
    title: listing.title,
    listingType: listing.listingType,
    pricingType: listing.pricingType,
    priceLabel: formatEquipmentServicePrice(listing),
    categoryName: listing.categoryName,
    locationNote: listing.locationNote,
    coverImage: listing.coverImage,
    ownerName: listing.ownerName,
  };
}
