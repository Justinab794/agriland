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
import { initialCreateReportActionState } from "@/lib/reports/action-state";
import { createUserReportAction } from "@/lib/reports/actions";

/**
 * Reports the sender of an enquiry (Phase 2F) — the only existing UI
 * surface where one user is shown another user's identity, so it's the
 * concrete entry point for "report a user" rather than a standalone
 * user-profile-reporting system (no user-profile page exists to attach one
 * to). Rendered only inside `OwnerEnquiries`, itself only reachable from
 * the authenticated `/account` page, so no separate auth gate is needed
 * here.
 */
export function ReportSenderButton({ senderId }: { senderId: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(
    createUserReportAction,
    initialCreateReportActionState,
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 outline-none hover:text-destructive hover:underline focus-visible:underline"
      >
        <Flag className="size-3" aria-hidden="true" />
        Report sender
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Report this sender</DialogTitle>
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
              <input type="hidden" name="reportedUserId" value={senderId} />

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="report-user-reason">Reason</Label>
                <Textarea
                  id="report-user-reason"
                  name="reason"
                  required
                  rows={4}
                  maxLength={1000}
                  placeholder="What's wrong with this enquiry?"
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
