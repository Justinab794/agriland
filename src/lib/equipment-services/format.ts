import { formatInrFull } from "@/lib/listings/format";
import type { EquipmentCondition, EquipmentServiceListingType, EquipmentServiceStatus, PricingType } from "@/lib/equipment-services/types";

/**
 * Display formatting for Equipment & Services — mirrors
 * `src/lib/products/format.ts`'s role, adapted for a pricing model that
 * isn't always a fixed numeric amount (see `PricingType`'s own comment).
 * Reuses `formatInrFull` directly rather than duplicating Indian digit
 * grouping.
 */

export const LISTING_TYPE_LABEL: Record<EquipmentServiceListingType, string> = {
  equipment: "Equipment",
  service: "Service",
};

export const PRICING_TYPE_LABEL: Record<PricingType, string> = {
  fixed: "Fixed price",
  per_hour: "Per hour",
  per_day: "Per day",
  per_acre: "Per acre",
  per_trip: "Per trip",
  per_unit: "Per unit",
  negotiable: "Negotiable",
  contact_for_price: "Contact for price",
};

export const PRICING_TYPE_SUFFIX: Record<PricingType, string> = {
  fixed: "",
  per_hour: " / hour",
  per_day: " / day",
  per_acre: " / acre",
  per_trip: " / trip",
  per_unit: " / unit",
  negotiable: "",
  contact_for_price: "",
};

export const CONDITION_LABEL: Record<EquipmentCondition, string> = {
  new: "New",
  used: "Used",
  refurbished: "Refurbished",
};

export const EQUIPMENT_SERVICE_STATUS_LABEL: Record<EquipmentServiceStatus, string> = {
  draft: "Draft",
  pending: "Pending review",
  published: "Published",
  rejected: "Rejected",
  archived: "Archived",
};

/**
 * The one place that turns `pricingType` + `priceAmount` into display text —
 * "₹5,20,000", "₹1,500 / acre", "Negotiable", "Contact for price". Never
 * assumes every listing has a fixed one-time price, unlike
 * `formatProductPrice`.
 */
export function formatEquipmentServicePrice(listing: {
  pricingType: PricingType;
  priceAmount: number | null;
}): string {
  if (listing.pricingType === "negotiable") return "Negotiable";
  if (listing.pricingType === "contact_for_price") return "Contact for price";
  if (listing.priceAmount === null) return "Contact for price";
  return `${formatInrFull(listing.priceAmount)}${PRICING_TYPE_SUFFIX[listing.pricingType]}`;
}
