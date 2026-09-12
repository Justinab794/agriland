/**
 * State shape for `createEquipmentServiceAction`/`updateEquipmentServiceAction`
 * (see `src/lib/equipment-services/actions.ts`). Kept out of that file for
 * the same reason as `src/lib/products/action-state.ts`: a `"use server"`
 * file may only export async functions, not plain objects.
 */
export type EquipmentServiceActionState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; message: string; listingId: string }
  /** Listing row was created/updated, but one or more photos failed to upload. */
  | { status: "partial"; message: string; listingId: string };

export const initialEquipmentServiceActionState: EquipmentServiceActionState = {
  status: "idle",
};
