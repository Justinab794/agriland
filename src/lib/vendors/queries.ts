import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import type { VendorProfile } from "@/lib/vendors/types";

/** Data-access layer for `public.vendor_profiles`. */

type VendorProfileRow = Database["public"]["Tables"]["vendor_profiles"]["Row"];

function mapVendorProfileRow(row: VendorProfileRow): VendorProfile {
  return {
    id: row.id,
    businessName: row.business_name,
    businessDescription: row.business_description,
    whatsappNumber: row.whatsapp_number,
    logoUrl: row.logo_url,
    storeAddress: row.store_address,
    gstin: row.gstin,
    isVerified: row.is_verified,
    subscriptionTier: row.subscription_tier,
    subscriptionExpiresAt: row.subscription_expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** The current user's own vendor profile, or null if they've never set one. */
export async function getVendorProfile(userId: string): Promise<VendorProfile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vendor_profiles")
    .select()
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapVendorProfileRow(data) : null;
}

/**
 * Vendor profiles for a batch of ids — e.g. every vendor whose products
 * appear on a marketplace results page. Exactly one query regardless of how
 * many vendors, same batching reasoning as `getPublicProfilesByIds` in
 * `src/lib/profiles/queries.ts`. RLS means a row is only actually returned
 * for an id if the caller is that vendor, or that vendor owns at least one
 * published product (see the migration) — an id with neither is simply
 * absent from the returned map.
 */
export async function getVendorProfilesByIds(vendorIds: string[]): Promise<Map<string, VendorProfile>> {
  const uniqueIds = Array.from(new Set(vendorIds));
  if (uniqueIds.length === 0) return new Map();

  const supabase = await createClient();
  const { data, error } = await supabase.from("vendor_profiles").select().in("id", uniqueIds);
  if (error) throw error;
  return new Map(data.map((row) => [row.id, mapVendorProfileRow(row)]));
}

/** Fields a vendor can supply about their optional store/business — every field is independently optional. */
export interface VendorProfileInput {
  businessName?: string | null;
  businessDescription?: string | null;
  whatsappNumber?: string | null;
  storeAddress?: string | null;
  gstin?: string | null;
}

/**
 * Lazily creates or updates the current user's own vendor profile — called
 * from `createProductAction`, never as a separate mandatory onboarding step
 * (see the Agri Products & Prices audit / docs/DATABASE.md: "Do not block a
 * user from listing a product simply because they have not filled out a
 * vendor profile"). Only ever writes `id` plus whichever of the five
 * business-facing fields the caller actually passes — a key left `undefined`
 * is omitted from the write entirely (Supabase's upsert only touches
 * columns present in the payload), so leaving a field blank on a later
 * product listing never erases a value the vendor already saved earlier.
 * `is_verified`/`subscription_tier`/`subscription_expires_at` are never
 * accepted by this function's own signature at all — and even if a caller
 * tried, the migration's column-scoped grants would reject them from this
 * RLS-respecting client regardless.
 */
export async function upsertVendorProfile(userId: string, input: VendorProfileInput): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("vendor_profiles").upsert(
    {
      id: userId,
      ...(input.businessName !== undefined ? { business_name: input.businessName } : {}),
      ...(input.businessDescription !== undefined
        ? { business_description: input.businessDescription }
        : {}),
      ...(input.whatsappNumber !== undefined ? { whatsapp_number: input.whatsappNumber } : {}),
      ...(input.storeAddress !== undefined ? { store_address: input.storeAddress } : {}),
      ...(input.gstin !== undefined ? { gstin: input.gstin } : {}),
    },
    { onConflict: "id" },
  );
  if (error) throw error;
}
