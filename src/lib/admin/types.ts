import type { Report } from "@/lib/reports/types";

/**
 * A report with enough target/reporter context for an admin to review it,
 * without exposing private `auth.users` data (no email, no phone — see
 * `src/lib/admin/queries.ts`). Display names come only from
 * `public.profiles`, which never stores private auth fields in the first
 * place.
 */
export interface ReportWithTarget extends Report {
  /** Populated for `targetType: "listing"`. Null if the listing was deleted or the lookup failed. */
  listingTitle: string | null;
  /** Populated for `targetType: "user"`, from `public.profiles.display_name`. Null if unset. */
  reportedUserDisplayName: string | null;
  /** From `public.profiles.display_name`. Null if the reporter hasn't set one. */
  reporterDisplayName: string | null;
}
