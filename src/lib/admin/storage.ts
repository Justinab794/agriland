import "server-only";

import { createAdminClient } from "@/lib/supabase/admin-client";

/**
 * Admin-only Storage cleanup, using the service-role client's Storage API
 * directly. Regular owner-scoped Storage delete helpers (e.g.
 * `deleteListingImageObjectFromBrowser`) are tied to the *calling* user's
 * own `auth.uid()` folder and are rejected by Storage RLS for any other
 * user's objects — which is exactly the case here, since an admin is
 * cleaning up another user's content. The service-role client bypasses
 * that RLS the same way it bypasses Postgres RLS elsewhere.
 *
 * Best-effort: logs and continues rather than throwing, so a permanent
 * content delete (which has already removed the DB row by the time this is
 * called) is never left half-done by a Storage-side failure. Never invoked
 * with an unverified path — callers must derive `paths` from this exact
 * record's own image rows (via `listingImagePathFromUrl` and friends),
 * never from client input.
 */
export async function adminDeleteStorageObjects(bucket: string, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  try {
    const admin = createAdminClient();
    const { error } = await admin.storage.from(bucket).remove(paths);
    if (error) throw error;
  } catch (error) {
    console.error(`adminDeleteStorageObjects: failed to remove from "${bucket}"`, error);
  }
}
