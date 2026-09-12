import type { ProductAvailability, ProductPriceUnit } from "@/lib/products/types";

/**
 * Shared client + server validation for "List Your Product" — same role as
 * `src/lib/listings/validation.ts` for "List Your Land": imported by both
 * the form (pre-submit UX) and `src/lib/products/actions.ts` (authoritative
 * — never trust the client). Bounds here are application-level UX choices;
 * the database's own CHECK constraints (see
 * supabase/migrations/20260829000000_create_agri_products_foundation.sql)
 * are the actual safety net.
 *
 * Image validation (`isValidImageFile`, `MAX_IMAGE_SIZE_BYTES`,
 * `ALLOWED_IMAGE_MIME_TYPES`) is deliberately NOT duplicated here — the
 * `product-images` bucket has the exact same 5 MB / jpeg-png-webp limits as
 * `listing-images`, so `list-product-form.tsx` and
 * `src/lib/products/actions.ts` import those directly from
 * `@/lib/listings/validation` instead of risking two copies drifting apart.
 */

export const MIN_TITLE_LENGTH = 3;
export const MAX_TITLE_LENGTH = 200; // matches the `products.title` CHECK constraint
export const MIN_DESCRIPTION_LENGTH = 10;
export const MAX_DESCRIPTION_LENGTH = 4000;
export const MAX_BRAND_LENGTH = 120; // matches the `products.brand` CHECK constraint
export const MAX_UNIT_LABEL_LENGTH = 40; // matches the `products.unit_label` CHECK constraint

export const MAX_PRODUCT_IMAGES = 8;

export const PRODUCT_PRICE_UNITS: ProductPriceUnit[] = [
  "per_unit",
  "per_kg",
  "per_quintal",
  "per_litre",
  "total",
];

export const PRODUCT_AVAILABILITIES: ProductAvailability[] = [
  "in_stock",
  "out_of_stock",
  "made_to_order",
  "seasonal",
];

export function isValidProductTitle(title: string): boolean {
  return title.length >= MIN_TITLE_LENGTH && title.length <= MAX_TITLE_LENGTH;
}

export function isValidProductDescription(description: string): boolean {
  return description.length >= MIN_DESCRIPTION_LENGTH && description.length <= MAX_DESCRIPTION_LENGTH;
}

export function isValidBrand(value: string): boolean {
  return value.length <= MAX_BRAND_LENGTH;
}

export function isValidUnitLabel(value: string): boolean {
  return value.length <= MAX_UNIT_LABEL_LENGTH;
}

export function isValidProductPriceUnit(value: string): value is ProductPriceUnit {
  return (PRODUCT_PRICE_UNITS as string[]).includes(value);
}

export function isValidProductAvailability(value: string): value is ProductAvailability {
  return (PRODUCT_AVAILABILITIES as string[]).includes(value);
}

/** Matches the `products.price` CHECK (`>= 0`) but tightened to `> 0` at the app layer — same "stricter than the DB" choice `listings.isValidPrice` already makes; a real marketplace listing shouldn't be priced at zero. */
export function isValidProductPrice(price: number): boolean {
  return Number.isFinite(price) && price > 0;
}

/** Only ever checked when the vendor actually enters a value — quantity is optional. */
export function isValidQuantityAvailable(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}
