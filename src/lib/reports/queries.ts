import type { NewReportInput } from "@/lib/reports/types";
import { createClient } from "@/lib/supabase/server";

/**
 * Ordinary, RLS-respecting data access for reports (Phase 2F, targets
 * widened by the pre-launch admin foundation). Only ever inserts — there
 * is no SELECT policy for `authenticated` on `public.reports` at all, so a
 * report can never be read back through this client. Reading/managing
 * reports is exclusively an admin operation — see `src/lib/admin/queries.ts`,
 * which uses the privileged service-role client.
 *
 * RLS requires `reporter_id = auth.uid()`; the table's own
 * `reports_target_matches_type` CHECK enforces that exactly one of
 * `listing_id`/`product_id`/`equipment_service_id`/`reported_user_id` is
 * set, matching `target_type` — not just application code.
 */
export async function createReport(input: NewReportInput): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("reports").insert({
    reporter_id: input.reporterId,
    target_type: input.targetType,
    listing_id: input.listingId ?? null,
    product_id: input.productId ?? null,
    equipment_service_id: input.equipmentServiceId ?? null,
    reported_user_id: input.reportedUserId ?? null,
    reason: input.reason,
  });
  if (error) throw error;
}
