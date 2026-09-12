/**
 * Shape of a row in `public.vendor_profiles` (see
 * supabase/migrations/20260829000000_create_agri_products_foundation.sql).
 * A 1:1 extension of `auth.users` for optional, supplementary business
 * display data — a sibling to `public.profiles`, never a replacement for
 * it. Product ownership never depends on this table (see
 * `ProductRecord.vendorId`).
 */
export interface VendorProfile {
  id: string;
  businessName: string | null;
  businessDescription: string | null;
  whatsappNumber: string | null;
  logoUrl: string | null;
  /** Optional, vendor-supplied free-text store/business address — never verified, never a shipping/geocoding field. */
  storeAddress: string | null;
  /** Optional, vendor-supplied GSTIN — display information only, never verified by AgriLand. */
  gstin: string | null;
  /** Monetization/trust readiness field, inert in this step — see the migration. */
  isVerified: boolean;
  /** Monetization-readiness field, inert in this step. */
  subscriptionTier: "free" | "basic" | "pro";
  /** Monetization-readiness field, inert in this step. */
  subscriptionExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}
