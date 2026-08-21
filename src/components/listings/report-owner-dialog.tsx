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
import { createUserReportAction } from "@/lib/reports/actions";

/**
 * "Report this owner" — the missing entry point for `target_type: 'user'`
 * reports from a public listing page (until now, `createUserReportAction`
 * was only reachable from `ReportSenderButton` inside the already-
 * authenticated `/account` → Enquiries Received list, so a report against
 * a listing owner who'd never sent an enquiry had no UI path at all).
 *
 * Reuses `createUserReportAction` unchanged — no new Server Action, no new
 * query, no new table. Mirrors `ReportListingDialog`'s structure exactly
 * (including not wiring up pending-action resume after a signed-out →
 * auth-modal → sign-in round trip, the same deliberate scope reduction),
 * differing only in which hidden field it submits: `reportedUserId`
 * instead of `listingId`. Unlike `ReportSenderButton` (only ever rendered
 * on an authenticated page), this needs its own auth gate since the
 * listing detail page is public.
 */
export function ReportOwnerDialog({
  ownerId,
  isAuthenticated,
}: {
  ownerId: string;
  isAuthenticated: boolean;
}) {
  const requireAuth = useRequireAuth();
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(
    createUserReportAction,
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
        Report this owner
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Report this owner</DialogTitle>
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
              <input type="hidden" name="reportedUserId" value={ownerId} />

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="report-owner-reason">Reason</Label>
                <Textarea
                  id="report-owner-reason"
                  name="reason"
                  required
                  rows={4}
                  maxLength={1000}
                  placeholder="What's wrong with this owner?"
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
