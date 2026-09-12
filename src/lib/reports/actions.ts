"use server";

import type { CreateReportActionState } from "@/lib/reports/action-state";
import { createReport } from "@/lib/reports/queries";
import { getAuthUser } from "@/lib/supabase/auth";

const MIN_REASON_LENGTH = 1;
const MAX_REASON_LENGTH = 1000;
const UNIQUE_VIOLATION = "23505";

function errorState(message: string): CreateReportActionState {
  return { status: "error", message };
}

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === UNIQUE_VIOLATION
  );
}

/**
 * Reports a listing. Resolves `reporterId` from the authenticated session
 * — never a client-submitted field. The database's unique partial index
 * (one open report per reporter per target) is the actual duplicate guard;
 * a 23505 violation is translated into an honest, specific message rather
 * than a generic failure.
 */
export async function createListingReportAction(
  _prevState: CreateReportActionState,
  formData: FormData,
): Promise<CreateReportActionState> {
  const user = await getAuthUser();
  if (!user) {
    return errorState("You must be signed in to report a listing.");
  }

  const listingId = readString(formData, "listingId");
  const reason = readString(formData, "reason");

  if (!listingId) {
    return errorState("Missing listing.");
  }
  if (reason.length < MIN_REASON_LENGTH || reason.length > MAX_REASON_LENGTH) {
    return errorState("Enter a reason for this report.");
  }

  try {
    await createReport({ reporterId: user.id, targetType: "listing", listingId, reason });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return errorState("You've already reported this listing.");
    }
    console.error("createListingReportAction failed", error);
    return errorState("Something went wrong submitting your report. Please try again.");
  }

  return { status: "success", message: "Thanks — your report has been submitted for review." };
}

/** Reports a product — mirrors `createListingReportAction` exactly, for `target_type: "product"`. */
export async function createProductReportAction(
  _prevState: CreateReportActionState,
  formData: FormData,
): Promise<CreateReportActionState> {
  const user = await getAuthUser();
  if (!user) {
    return errorState("You must be signed in to report a product.");
  }

  const productId = readString(formData, "productId");
  const reason = readString(formData, "reason");

  if (!productId) {
    return errorState("Missing product.");
  }
  if (reason.length < MIN_REASON_LENGTH || reason.length > MAX_REASON_LENGTH) {
    return errorState("Enter a reason for this report.");
  }

  try {
    await createReport({ reporterId: user.id, targetType: "product", productId, reason });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return errorState("You've already reported this product.");
    }
    console.error("createProductReportAction failed", error);
    return errorState("Something went wrong submitting your report. Please try again.");
  }

  return { status: "success", message: "Thanks — your report has been submitted for review." };
}

/** Reports an equipment/service listing — mirrors `createListingReportAction` exactly, for `target_type: "equipment_service"`. */
export async function createEquipmentServiceReportAction(
  _prevState: CreateReportActionState,
  formData: FormData,
): Promise<CreateReportActionState> {
  const user = await getAuthUser();
  if (!user) {
    return errorState("You must be signed in to report a listing.");
  }

  const equipmentServiceId = readString(formData, "equipmentServiceId");
  const reason = readString(formData, "reason");

  if (!equipmentServiceId) {
    return errorState("Missing listing.");
  }
  if (reason.length < MIN_REASON_LENGTH || reason.length > MAX_REASON_LENGTH) {
    return errorState("Enter a reason for this report.");
  }

  try {
    await createReport({
      reporterId: user.id,
      targetType: "equipment_service",
      equipmentServiceId,
      reason,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return errorState("You've already reported this listing.");
    }
    console.error("createEquipmentServiceReportAction failed", error);
    return errorState("Something went wrong submitting your report. Please try again.");
  }

  return { status: "success", message: "Thanks — your report has been submitted for review." };
}

/** Reports a user (currently only reachable by reporting an enquiry's sender — see `ReportSenderButton`). */
export async function createUserReportAction(
  _prevState: CreateReportActionState,
  formData: FormData,
): Promise<CreateReportActionState> {
  const user = await getAuthUser();
  if (!user) {
    return errorState("You must be signed in to report a user.");
  }

  const reportedUserId = readString(formData, "reportedUserId");
  const reason = readString(formData, "reason");

  if (!reportedUserId) {
    return errorState("Missing user.");
  }
  if (reportedUserId === user.id) {
    return errorState("You can't report yourself.");
  }
  if (reason.length < MIN_REASON_LENGTH || reason.length > MAX_REASON_LENGTH) {
    return errorState("Enter a reason for this report.");
  }

  try {
    await createReport({ reporterId: user.id, targetType: "user", reportedUserId, reason });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return errorState("You've already reported this user.");
    }
    console.error("createUserReportAction failed", error);
    return errorState("Something went wrong submitting your report. Please try again.");
  }

  return { status: "success", message: "Thanks — your report has been submitted for review." };
}
