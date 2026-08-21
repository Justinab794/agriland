import type { DealType, LandType, PriceUnit } from "@/lib/listings/types";

/**
 * Shared client + server validation for the "List Your Land" form. Imported
 * by both `list-your-land-form.tsx` (pre-submit UX) and
 * `src/lib/listings/actions.ts` (authoritative — never trust the client).
 * Bounds here are application-level UX choices; the database's own CHECK
 * constraints (see supabase/migrations/) are the actual safety net.
 */

export const MIN_TITLE_LENGTH = 5;
export const MAX_TITLE_LENGTH = 200; // matches the `listings.title` CHECK constraint
export const MIN_DESCRIPTION_LENGTH = 20;
export const MAX_DESCRIPTION_LENGTH = 4000;

export const MAX_IMAGES = 8;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // matches the storage bucket's file_size_limit
export const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const DEAL_TYPES: DealType[] = ["sale", "rent", "lease"];
export const LAND_TYPES: LandType[] = ["agricultural", "farmland", "plantation", "orchard"];
export const PRICE_UNITS: PriceUnit[] = ["total", "per_year", "per_month", "per_acre"];

export function isValidDealType(value: string): value is DealType {
  return (DEAL_TYPES as string[]).includes(value);
}

export function isValidLandType(value: string): value is LandType {
  return (LAND_TYPES as string[]).includes(value);
}

export function isValidPriceUnit(value: string): value is PriceUnit {
  return (PRICE_UNITS as string[]).includes(value);
}

export function isValidTitle(title: string): boolean {
  return title.length >= MIN_TITLE_LENGTH && title.length <= MAX_TITLE_LENGTH;
}

export function isValidDescription(description: string): boolean {
  return (
    description.length >= MIN_DESCRIPTION_LENGTH &&
    description.length <= MAX_DESCRIPTION_LENGTH
  );
}

export function isValidAcreage(acreage: number): boolean {
  return Number.isFinite(acreage) && acreage > 0;
}

export function isValidPrice(price: number): boolean {
  return Number.isFinite(price) && price > 0;
}

export function isValidImageFile(file: File): boolean {
  return (
    (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type) &&
    file.size > 0 &&
    file.size <= MAX_IMAGE_SIZE_BYTES
  );
}
