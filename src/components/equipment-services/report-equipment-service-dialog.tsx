"use client";

import { Flag } from "lucide-react";
import { useActionState, useState } from "react";

import { SubmitButton } from "@/components/auth/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { initialCreateReportActionState } from "@/lib/reports/action-state";
import { createEquipmentServiceReportAction } from "@/lib/reports/actions";

/**
 * "Report this listing" — mirrors `ReportListingDialog` exactly (see that
 * component for the reasoning behind the low-emphasis text-link styling and
 * the deliberate lack of pending-action resume after sign-in).
 */
export function ReportEquipmentServiceDialog({
  equipmentServiceId,
  isAuthenticated,
}: {
  equipmentServiceId: string;
  isAuthenticated: boolean;
}) {
  const requireAuth = useRequireAuth();
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(
    createEquipmentServiceReportAction,
    initialCreateReportActionState,
  );

  function handleOpen() {
    requireAuth(isAuthenticated, () => setOpen(true));
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 outline-none hover:text-destructive hover:underline focus-visible:underline"
      >
        <Flag className="size-3.5" aria-hidden="true" />
        Report this listing
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Report this listing</DialogTitle>
            <DialogDescription>
              Let us know what&apos;s wrong — our team will review it.
            </DialogDescription>
          </DialogHeader>

          {state.status === "success" ? (
            <Alert>
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          ) : (
            <form action={formAction} className="flex flex-col gap-4">
              <input type="hidden" name="equipmentServiceId" value={equipmentServiceId} />

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="report-equipment-service-reason">Reason</Label>
                <Textarea
                  id="report-equipment-service-reason"
                  name="reason"
                  required
                  rows={4}
                  maxLength={1000}
                  placeholder="What's wrong with this listing?"
                />
              </div>

              {state.status === "error" && (
                <Alert variant="destructive">
                  <AlertDescription>{state.message}</AlertDescription>
                </Alert>
              )}

              <SubmitButton variant="destructive" className="w-full" pendingText="Submitting…">
                Submit Report
              </SubmitButton>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
