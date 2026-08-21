/**
 * Shape of a row in `public.reports` (see
 * supabase/migrations/20260824010000_create_reports.sql). Supports both
 * listing and user reports in one table — exactly one of `listingId` /
 * `reportedUserId` is set, matching `targetType`.
 */
export type ReportTargetType = "listing" | "user";
export type ReportStatus = "open" | "resolved" | "dismissed";

export interface Report {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  listingId: string | null;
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
  reportedUserId?: string;
  reason: string;
}
