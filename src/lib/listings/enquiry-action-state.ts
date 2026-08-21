/**
 * State shape for `createEnquiryAction` (see
 * `src/lib/listings/enquiry-actions.ts`). Kept out of that file for the
 * same reason as `src/lib/listings/action-state.ts`: a `"use server"` file
 * may only export async functions, not plain objects.
 */
export type CreateEnquiryActionState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; message: string };

export const initialCreateEnquiryActionState: CreateEnquiryActionState = {
  status: "idle",
};
