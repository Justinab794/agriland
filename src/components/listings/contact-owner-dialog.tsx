"use client";

import { MessageCircle } from "lucide-react";
import { useActionState, useState } from "react";

import { SubmitButton } from "@/components/auth/submit-button";
import { ResumePendingAction } from "@/components/listings/resume-pending-action";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { initialCreateEnquiryActionState } from "@/lib/listings/enquiry-action-state";
import { createEnquiryAction } from "@/lib/listings/enquiry-actions";

/**
 * Real Contact Owner (Phase 2E) — replaces the Phase 2D placeholder that
 * could only say "not available yet." Submitting creates a real row in
 * `public.enquiries`; nothing is claimed as sent unless that insert
 * actually succeeds (see `createEnquiryAction`).
 */
export function ContactOwnerDialog({
  listingId,
  isAuthenticated,
}: {
  listingId: string;
  isAuthenticated: boolean;
}) {
  const requireAuth = useRequireAuth();
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(
    createEnquiryAction,
    initialCreateEnquiryActionState,
  );

  function handleOpen() {
    requireAuth(isAuthenticated, () => setOpen(true), {
      type: "contact-owner",
      listingSlug: listingId,
    });
  }

  return (
    <>
      {/* Resumes opening this dialog if the auth modal interrupted the click. */}
      <ResumePendingAction onContactOwner={() => setOpen(true)} />

      <Button type="button" onClick={handleOpen} className="flex-1 gap-1.5">
        <MessageCircle className="size-4" aria-hidden="true" />
        Contact Owner
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Contact Owner</DialogTitle>
            <DialogDescription>
              Send your details and a message — the owner will see this in
              their AgriLand account.
            </DialogDescription>
          </DialogHeader>

          {state.status === "success" ? (
            <Alert>
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          ) : (
            <form action={formAction} className="flex flex-col gap-4">
              <input type="hidden" name="listingId" value={listingId} />

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="enquiry-name">Your name</Label>
                <Input
                  id="enquiry-name"
                  name="name"
                  required
                  maxLength={120}
                  placeholder="Your name"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="enquiry-contact">Phone or email</Label>
                <Input
                  id="enquiry-contact"
                  name="contact"
                  required
                  maxLength={200}
                  placeholder="Phone or email"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="enquiry-message">Message</Label>
                <Textarea
                  id="enquiry-message"
                  name="message"
                  required
                  rows={4}
                  maxLength={2000}
                  placeholder="I'm interested in this land — is it still available?"
                />
              </div>

              {state.status === "error" && (
                <Alert variant="destructive">
                  <AlertDescription>{state.message}</AlertDescription>
                </Alert>
              )}

              <SubmitButton className="w-full" pendingText="Sending…">
                Send Enquiry
              </SubmitButton>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
