/**
 * State shape for `createListingReportAction` / `createUserReportAction`
 * (see `src/lib/reports/actions.ts`). Kept out of that file for the same
 * reason as every other `action-state.ts` in this project: a `"use
 * server"` file may only export async functions, not plain objects.
 */
export type CreateReportActionState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; message: string };

export const initialCreateReportActionState: CreateReportActionState = {
  status: "idle",
};
