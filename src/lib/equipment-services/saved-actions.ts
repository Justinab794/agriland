"use server";

import { saveEquipmentService, unsaveEquipmentService } from "@/lib/equipment-services/queries";
import { getAuthUser } from "@/lib/supabase/auth";

export type SavedEquipmentServiceActionResult = { ok: true } | { ok: false; message: string };

/** Save/unsave an equipment/service listing for the current user — mirrors `saveProductAction`/`unsaveProductAction` exactly, for `saved_equipment_services` instead of `saved_products`. Runs server-side so `user_id` always comes from the authenticated session. */
export async function saveEquipmentServiceAction(
  listingId: string,
): Promise<SavedEquipmentServiceActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in to save listings." };
  }
  try {
    await saveEquipmentService(user.id, listingId);
    return { ok: true };
  } catch (error) {
    console.error("saveEquipmentServiceAction failed", error);
    return { ok: false, message: "Couldn't save this listing. Please try again." };
  }
}

export async function unsaveEquipmentServiceAction(
  listingId: string,
): Promise<SavedEquipmentServiceActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }
  try {
    await unsaveEquipmentService(user.id, listingId);
    return { ok: true };
  } catch (error) {
    console.error("unsaveEquipmentServiceAction failed", error);
    return { ok: false, message: "Couldn't remove this listing. Please try again." };
  }
}
