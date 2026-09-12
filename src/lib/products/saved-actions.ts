"use server";

import { saveProduct, unsaveProduct } from "@/lib/products/queries";
import { getAuthUser } from "@/lib/supabase/auth";

export type SavedProductActionResult = { ok: true } | { ok: false; message: string };

/** Save/unsave a product for the current user — mirrors `saveListingAction`/`unsaveListingAction` in `src/lib/listings/bookmark-actions.ts` exactly, for `saved_products` instead of `saved_listings`. Runs server-side so `user_id` always comes from the authenticated session, never a client-submitted value. */
export async function saveProductAction(productId: string): Promise<SavedProductActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in to save products." };
  }
  try {
    await saveProduct(user.id, productId);
    return { ok: true };
  } catch (error) {
    console.error("saveProductAction failed", error);
    return { ok: false, message: "Couldn't save this product. Please try again." };
  }
}

export async function unsaveProductAction(productId: string): Promise<SavedProductActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }
  try {
    await unsaveProduct(user.id, productId);
    return { ok: true };
  } catch (error) {
    console.error("unsaveProductAction failed", error);
    return { ok: false, message: "Couldn't remove this product. Please try again." };
  }
}
