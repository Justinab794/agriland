/**
 * State shape for `createProductAction` (see `src/lib/products/actions.ts`).
 * Kept out of that file for the same reason as `src/lib/listings/action-state.ts`:
 * a `"use server"` file may only export async functions, not plain objects.
 */
export type CreateProductActionState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; message: string; productId: string }
  /** Product row was created, but one or more photos failed to upload. */
  | { status: "partial"; message: string; productId: string };

export const initialCreateProductActionState: CreateProductActionState = {
  status: "idle",
};
