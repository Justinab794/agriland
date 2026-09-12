/**
 * Shape of a row in `public.reports` (see
 * supabase/migrations/20260824010000_create_reports.sql, widened by
 * supabase/migrations/20260913010000_extend_reports_targets.sql to add
 * `product`/`equipment_service` targets alongside the original
 * `listing`/`user`). Exactly one of `listingId`/`productId`/
 * `equipmentServiceId`/`reportedUserId` is ever set, matching `targetType`
 * — enforced by the DB's own `reports_target_matches_type` CHECK, not just
 * application code.
 */
export type ReportTargetType = "listing" | "product" | "equipment_service" | "user";
export type ReportStatus = "open" | "resolved" | "dismissed";

export interface Report {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  listingId: string | null;
  productId: string | null;
  equipmentServiceId: string | null;
  reportedUserId: string | null;
  reason: string;
  status: ReportStatus;
  resolvedAt: string | null;
  resolvedBy: string | null;
  createdAt: string;
}

export interface NewReportInput {
  reporterId: string;
  targetType: ReportTargetType;
  listingId?: string;
  productId?: string;
  equipmentServiceId?: string;
  reportedUserId?: string;
  reason: string;
}
