import type { EquipmentCondition, EquipmentServiceListingType, PricingType } from "@/lib/equipment-services/types";

/**
 * Shared client + server validation for "List Your Equipment/Service" —
 * same role as `src/lib/products/validation.ts`. Bounds here are
 * application-level UX choices; the database's own CHECK constraints (see
 * supabase/migrations/20260912000000_create_equipment_services_foundation.sql)
 * are the actual safety net.
 *
 * Image validation (`isValidImageFile`, `MAX_IMAGE_SIZE_BYTES`) is
 * deliberately NOT duplicated here — the `equipment-service-images` bucket
 * has the exact same 5 MB / jpeg-png-webp limits as `product-images`/
 * `listing-images`, so the form and `actions.ts` import those directly from
 * `@/lib/listings/validation` instead of risking a third copy drifting
 * apart.
 */

export const MIN_TITLE_LENGTH = 3;
export const MAX_TITLE_LENGTH = 200; // matches the `equipment_services.title` CHECK constraint
export const MIN_DESCRIPTION_LENGTH = 20; // matches the `equipment_services.description` CHECK constraint
export const MAX_DESCRIPTION_LENGTH = 4000;
export const MAX_BRAND_LENGTH = 120;
export const MAX_MODEL_LENGTH = 120;
export const MAX_UNIT_LABEL_LENGTH = 40;
export const MAX_LOCATION_NOTE_LENGTH = 200;
export const MIN_YEAR = 1950;
export const MAX_YEAR = 2100;

export const MAX_EQUIPMENT_SERVICE_IMAGES = 8;

export const LISTING_TYPES: EquipmentServiceListingType[] = ["equipment", "service"];

export const EQUIPMENT_CONDITIONS: EquipmentCondition[] = ["new", "used", "refurbished"];

export const PRICING_TYPES: PricingType[] = [
  "fixed",
  "per_hour",
  "per_day",
  "per_acre",
  "per_trip",
  "per_unit",
  "negotiable",
  "contact_for_price",
];

/** Pricing types that never carry a numeric `priceAmount` — mirrors the DB CHECK constraint exactly. */
export const PRICING_TYPES_WITHOUT_AMOUNT: PricingType[] = ["negotiable", "contact_for_price"];

export function isValidListingType(value: string): value is EquipmentServiceListingType {
  return (LISTING_TYPES as string[]).includes(value);
}

export function isValidEquipmentCondition(value: string): value is EquipmentCondition {
  return (EQUIPMENT_CONDITIONS as string[]).includes(value);
}

export function isValidPricingType(value: string): value is PricingType {
  return (PRICING_TYPES as string[]).includes(value);
}

export function pricingTypeRequiresAmount(pricingType: PricingType): boolean {
  return !PRICING_TYPES_WITHOUT_AMOUNT.includes(pricingType);
}

export function isValidTitle(title: string): boolean {
  return title.length >= MIN_TITLE_LENGTH && title.length <= MAX_TITLE_LENGTH;
}

export function isValidDescription(description: string): boolean {
  return description.length >= MIN_DESCRIPTION_LENGTH && description.length <= MAX_DESCRIPTION_LENGTH;
}

export function isValidBrand(value: string): boolean {
  return value.length <= MAX_BRAND_LENGTH;
}

export function isValidModel(value: string): boolean {
  return value.length <= MAX_MODEL_LENGTH;
}

export function isValidYear(value: number): boolean {
  return Number.isInteger(value) && value >= MIN_YEAR && value <= MAX_YEAR;
}

export function isValidUnitLabel(value: string): boolean {
  return value.length <= MAX_UNIT_LABEL_LENGTH;
}

export function isValidLocationNote(value: string): boolean {
  return value.length <= MAX_LOCATION_NOTE_LENGTH;
}

/** Matches the DB CHECK (`>= 0`) but tightened to `> 0` at the app layer — same "stricter than the DB" choice `products.isValidProductPrice` already makes. */
export function isValidPriceAmount(price: number): boolean {
  return Number.isFinite(price) && price > 0;
}
