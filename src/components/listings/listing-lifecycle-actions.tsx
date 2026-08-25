"use client";

import { Archive, RotateCcw } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { archiveListingAction, restoreListingAction } from "@/lib/listings/actions";
import type { ListingStatus } from "@/lib/listings/types";

interface LifecycleActionProps {
  listingId: string;
  /** Called only after the server confirms the change — lets `MyListingsManager` move the row between tabs without a full page reload. */
  onStatusChange: (listingId: string, status: ListingStatus) => void;
}

/**
 * Archive/Restore (Phase 4C) — replaces Phase 2D's double-click "Confirm?"
 * button with a real confirmation dialog, per this batch's explicit UX
 * requirement. Both reuse the existing server actions unchanged
 * (`archiveListingAction`) or its new, symmetric counterpart
 * (`restoreListingAction`) — this file only adds confirmation UI and wires
 * the result into local `My Listings` state instead of `router.refresh()`.
 * Secondary, low-emphasis styling throughout (ghost buttons, muted text) —
 * View/Edit stay the visually primary row actions.
 */

export function ArchiveListingButton({ listingId, onStatusChange }: LifecycleActionProps) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleConfirm() {
    setPending(true);
    const result = await archiveListingAction(listingId);
    setPending(false);

    if (result.ok) {
      setOpen(false);
      onStatusChange(listingId, "archived");
      showToast("Listing archived — it's no longer visible in the marketplace.");
    } else {
      showToast(result.message);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className="shrink-0 gap-1.5 text-muted-foreground"
      >
        <Archive className="size-3.5" aria-hidden="true" />
        Archive
      </Button>

      <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Archive this listing?</DialogTitle>
            <DialogDescription>
              Your property will no longer appear in the public marketplace. You can restore it
              from My Listings any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={handleConfirm} disabled={pending}>
              {pending ? "Archiving…" : "Archive Listing"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function RestoreListingButton({ listingId, onStatusChange }: LifecycleActionProps) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleConfirm() {
    setPending(true);
    const result = await restoreListingAction(listingId);
    setPending(false);

    if (result.ok) {
      setOpen(false);
      onStatusChange(listingId, "published");
      showToast("Listing restored — it's live in the marketplace again.");
    } else {
      showToast(result.message);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className="shrink-0 gap-1.5 text-muted-foreground"
      >
        <RotateCcw className="size-3.5" aria-hidden="true" />
        Restore
      </Button>

      <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Restore listing?</DialogTitle>
            <DialogDescription>
              Your property will become visible in the marketplace again.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleConfirm} disabled={pending}>
              {pending ? "Restoring…" : "Restore Listing"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
