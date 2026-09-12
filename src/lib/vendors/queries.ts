import { createClient } from "@/lib/supabase/server";

/**
 * Data-access layer for `public.vendor_profiles`. Only one export exists yet
 * — this step (List Your Product) never shows or edits vendor-profile
 * fields itself; a future "Vendor Settings" feature would add
 * read/update helpers here, mirroring `src/lib/profiles/queries.ts`.
 */

/**
 * Lazily ensures a `vendor_profiles` row exists for this user — called after
 * a product is created, never as a separate mandatory onboarding step (see
 * the Agri Products & Prices audit / docs/DATABASE.md: "Do not block a user
 * from listing a product simply because they have not filled out a vendor
 * profile"). Only ever writes `id`; every other column keeps its database
 * default (`business_name` stays null, `is_verified`/`subscription_tier`/
 * `subscription_expires_at` are never touched here — and couldn't be from
 * this RLS-respecting client anyway: the migration's column-scoped grants
 * only allow `authenticated` to write `business_name`/`business_description`/
 * `whatsapp_number`/`logo_url`). `ignoreDuplicates` makes this a true no-op
 * if a row already exists — an existing vendor's own business_name/etc. are
 * never overwritten.
 */
export async function ensureVendorProfile(userId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("vendor_profiles")
    .upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true });
  if (error) throw error;
}
