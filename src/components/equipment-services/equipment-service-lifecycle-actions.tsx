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
import { archiveEquipmentServiceAction, restoreEquipmentServiceAction } from "@/lib/equipment-services/actions";
import type { EquipmentServiceStatus } from "@/lib/equipment-services/types";

interface LifecycleActionProps {
  listingId: string;
  /** Called only after the server confirms the change — lets `MyEquipmentServicesManager` move the row between tabs without a full page reload. */
  onStatusChange: (listingId: string, status: EquipmentServiceStatus) => void;
}

/**
 * Archive/Restore for equipment/service listings — mirrors
 * `product-lifecycle-actions.tsx` exactly (same confirmation-dialog UX,
 * same secondary/ghost styling), against
 * `archiveEquipmentServiceAction`/`restoreEquipmentServiceAction` instead.
 */

export function ArchiveEquipmentServiceButton({ listingId, onStatusChange }: LifecycleActionProps) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleConfirm() {
    setPending(true);
    const result = await archiveEquipmentServiceAction(listingId);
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
              Your listing will no longer appear in the public marketplace. You can restore it from
              My Listings any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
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

export function RestoreEquipmentServiceButton({ listingId, onStatusChange }: LifecycleActionProps) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleConfirm() {
    setPending(true);
    const result = await restoreEquipmentServiceAction(listingId);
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
            <DialogDescription>Your listing will become visible in the marketplace again.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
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
