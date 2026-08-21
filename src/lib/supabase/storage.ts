import { createClient } from "@/lib/supabase/server";

/**
 * Server-side helper for the `listing-images` Storage bucket (see
 * supabase/migrations/20260821000000_create_listing_images_storage_bucket.sql).
 * Storage-specific, kept separate from `src/lib/listings/queries.ts`, which
 * only talks to Postgres tables.
 *
 * Uploading is handled entirely client-side now — see
 * `src/lib/supabase/storage-client.ts` — so image bytes never pass through
 * a Server Action (fixes the "Body exceeded 1 MB limit" production bug:
 * Next.js's default Server Action body-size cap was being hit by
 * multi-megabyte photo uploads). This file only still needs to *delete*
 * objects server-side, for orphan cleanup after a listing/`listing_images`
 * write fails partway through (see `src/lib/listings/actions.ts`).
 */

const LISTING_IMAGES_BUCKET = "listing-images";

/**
 * Best-effort cleanup for an object that was uploaded successfully but
 * whose listing row or `listing_images` row failed to insert afterward —
 * avoids an orphaned file with no database reference. Swallows its own
 * errors; this is already the cleanup path, so there's nowhere further to
 * report a failure to. Uses the authenticated server client (cookie-based,
 * respects RLS) — the same "owner can delete their own folder" policy that
 * governs the browser upload also governs this.
 */
export async function deleteListingImageObject(path: string): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.storage.from(LISTING_IMAGES_BUCKET).remove([path]);
  } catch {
    // Best effort — an orphaned Storage object is a minor cleanup task,
    // not worth failing the user-facing action over.
  }
}
