/**
 * State shape for `createListingAction` (see `src/lib/listings/actions.ts`).
 * Kept out of that file for the same reason as `src/lib/auth/state.ts`: a
 * `"use server"` file may only export async functions, not plain objects.
 */
export type CreateListingActionState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; message: string; listingId: string }
  /** Listing row was created, but one or more photos failed to upload. */
  | { status: "partial"; message: string; listingId: string };

export const initialCreateListingActionState: CreateListingActionState = {
  status: "idle",
};
