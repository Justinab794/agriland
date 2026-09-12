/**
 * Shared client + server validation for the optional vendor/store details
 * section of "List Your Product". Bounds here match the `vendor_profiles`
 * CHECK constraints exactly (see
 * supabase/migrations/20260829000000_create_agri_products_foundation.sql
 * and 20260830000000_add_vendor_store_fields.sql) — the database's own
 * constraints are the actual safety net.
 *
 * GSTIN and store address are vendor-supplied display information only —
 * deliberately no format/checksum validation beyond a length cap. AgriLand
 * does not verify business credentials; over-validating a GSTIN's format
 * would risk rejecting a legitimate entry over cosmetic differences, and
 * would misrepresent this as a verification step it isn't.
 */

export const MAX_BUSINESS_NAME_LENGTH = 160;
export const MAX_BUSINESS_DESCRIPTION_LENGTH = 2000;
export const MAX_WHATSAPP_NUMBER_LENGTH = 20;
export const MAX_STORE_ADDRESS_LENGTH = 300;
export const MAX_GSTIN_LENGTH = 20;

export function isValidBusinessName(value: string): boolean {
  return value.length <= MAX_BUSINESS_NAME_LENGTH;
}

export function isValidBusinessDescription(value: string): boolean {
  return value.length <= MAX_BUSINESS_DESCRIPTION_LENGTH;
}

export function isValidWhatsappNumber(value: string): boolean {
  return value.length <= MAX_WHATSAPP_NUMBER_LENGTH;
}

export function isValidStoreAddress(value: string): boolean {
  return value.length <= MAX_STORE_ADDRESS_LENGTH;
}

export function isValidGstin(value: string): boolean {
  return value.length <= MAX_GSTIN_LENGTH;
}
