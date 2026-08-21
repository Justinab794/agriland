/**
 * State shape for `updateProfileAction` (see `src/lib/profiles/actions.ts`).
 * Kept out of that file for the same reason as `src/lib/auth/state.ts`: a
 * `"use server"` file may only export async functions, not plain objects.
 */
export type UpdateProfileActionState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; message: string };

export const initialUpdateProfileActionState: UpdateProfileActionState = {
  status: "idle",
};
