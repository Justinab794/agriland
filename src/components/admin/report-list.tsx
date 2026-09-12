"use client";

import { Flag } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  dismissReportAction,
  removeEquipmentServiceAction,
  removeListingAction,
  removeProductAction,
  suspendUserAction,
} from "@/lib/admin/actions";
import type { ReportWithTarget } from "@/lib/admin/types";

/**
 * Open-reports list for `/admin` (Phase 2F). Flat list, not a full table —
 * matches the "keep it minimal" scope. Removes a report from the visible
 * list optimistically once resolved/dismissed (server-verified by the
 * action itself; a failure leaves the row in place with a toast).
 */
export function ReportList({ reports: initialReports }: { reports: ReportWithTarget[] }) {
  const [reports, setReports] = useState(initialReports);

  function removeFromList(id: string) {
    setReports((current) => current.filter((report) => report.id !== id));
  }

  if (reports.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
        <Flag className="size-5 text-muted-foreground/50" aria-hidden="true" />
        No open reports.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {reports.map((report) => (
        <ReportRow key={report.id} report={report} onResolved={() => removeFromList(report.id)} />
      ))}
    </div>
  );
}

function ReportRow({
  report,
  onResolved,
}: {
  report: ReportWithTarget;
  onResolved: () => void;
}) {
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);

  async function handleRemoveListing() {
    if (!report.listingId) return;
    setPending(true);
    const result = await removeListingAction(report.id, report.listingId);
    setPending(false);
    if (result.ok) {
      showToast("Listing removed.");
      onResolved();
    } else {
      showToast(result.message);
    }
  }

  async function handleRemoveProduct() {
    if (!report.productId) return;
    setPending(true);
    const result = await removeProductAction(report.id, report.productId);
    setPending(false);
    if (result.ok) {
      showToast("Product removed.");
      onResolved();
    } else {
      showToast(result.message);
    }
  }

  async function handleRemoveEquipmentService() {
    if (!report.equipmentServiceId) return;
    setPending(true);
    const result = await removeEquipmentServiceAction(report.id, report.equipmentServiceId);
    setPending(false);
    if (result.ok) {
      showToast("Listing removed.");
      onResolved();
    } else {
      showToast(result.message);
    }
  }

  async function handleSuspendUser() {
    if (!report.reportedUserId) return;
    setPending(true);
    const result = await suspendUserAction(report.id, report.reportedUserId);
    setPending(false);
    if (result.ok) {
      showToast("User suspended.");
      onResolved();
    } else {
      showToast(result.message);
    }
  }

  async function handleDismiss() {
    setPending(true);
    const result = await dismissReportAction(report.id);
    setPending(false);
    if (result.ok) {
      showToast("Report dismissed.");
      onResolved();
    } else {
      showToast(result.message);
    }
  }

  const targetLabel = (() => {
    switch (report.targetType) {
      case "listing":
        return report.listingTitle ?? "Listing (unavailable)";
      case "product":
        return report.productTitle ?? "Product (unavailable)";
      case "equipment_service":
        return report.equipmentServiceTitle ?? "Listing (unavailable)";
      case "user":
        return report.reportedUserDisplayName ?? "AgriLand member";
    }
  })();

  const targetTypeLabel = {
    listing: "Listing report",
    product: "Product report",
    equipment_service: "Equipment/Service report",
    user: "User report",
  }[report.targetType];

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border/70 bg-card p-2.5 shadow-sm ring-1 ring-foreground/5 sm:p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{targetLabel}</p>
          <p className="text-xs text-muted-foreground">
            {targetTypeLabel} · reported by{" "}
            {report.reporterDisplayName ?? "an AgriLand member"} ·{" "}
            {new Date(report.createdAt).toLocaleDateString()}
          </p>
        </div>
        <Badge className="shrink-0 gap-1 border-transparent bg-muted px-1.5 font-medium text-muted-foreground">
          <span className="size-1.5 shrink-0 rounded-full bg-muted-foreground/50" aria-hidden="true" />
          {report.status}
        </Badge>
      </div>

      <p className="text-sm text-foreground">{report.reason}</p>

      <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-2">
        {report.targetType === "listing" && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleRemoveListing}
            disabled={pending}
          >
            Remove Listing
          </Button>
        )}
        {report.targetType === "product" && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleRemoveProduct}
            disabled={pending}
          >
            Remove Product
          </Button>
        )}
        {report.targetType === "equipment_service" && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleRemoveEquipmentService}
            disabled={pending}
          >
            Remove Listing
          </Button>
        )}
        {report.targetType === "user" && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleSuspendUser}
            disabled={pending}
          >
            Suspend User
          </Button>
        )}
        <Button type="button" variant="ghost" size="sm" onClick={handleDismiss} disabled={pending}>
          Dismiss
        </Button>
      </div>
    </div>
  );
}
