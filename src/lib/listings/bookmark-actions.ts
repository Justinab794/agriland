"use server";

import { saveListing, unsaveListing } from "@/lib/listings/queries";
import { getAuthUser } from "@/lib/supabase/auth";

export type BookmarkActionResult = { ok: true } | { ok: false; message: string };

/**
 * Save/unsave a real listing for the current user. Runs server-side so
 * `user_id` always comes from the authenticated session, never a
 * client-submitted value — same pattern as `createListingAction`. Called
 * imperatively from `bookmarks-store.tsx` (not via `<form action>`), which
 * Next.js Server Actions support directly.
 */
export async function saveListingAction(listingId: string): Promise<BookmarkActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in to save listings." };
  }
  try {
    await saveListing(user.id, listingId);
    return { ok: true };
  } catch (error) {
    console.error("saveListingAction failed", error);
    return { ok: false, message: "Couldn't save this listing. Please try again." };
  }
}

export async function unsaveListingAction(listingId: string): Promise<BookmarkActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }
  try {
    await unsaveListing(user.id, listingId);
    return { ok: true };
  } catch (error) {
    console.error("unsaveListingAction failed", error);
    return { ok: false, message: "Couldn't remove this listing. Please try again." };
  }
}
