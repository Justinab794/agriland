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
import { archiveProductAction, restoreProductAction } from "@/lib/products/actions";
import type { ProductStatus } from "@/lib/products/types";

interface LifecycleActionProps {
  productId: string;
  /** Called only after the server confirms the change — lets `MyProductsManager` move the row between tabs without a full page reload. */
  onStatusChange: (productId: string, status: ProductStatus) => void;
}

/**
 * Archive/Restore for agricultural products — mirrors
 * `listing-lifecycle-actions.tsx` exactly (same confirmation-dialog UX,
 * same secondary/ghost styling so View/Edit stay the row's primary
 * actions), against `archiveProductAction`/`restoreProductAction` instead.
 */

export function ArchiveProductButton({ productId, onStatusChange }: LifecycleActionProps) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleConfirm() {
    setPending(true);
    const result = await archiveProductAction(productId);
    setPending(false);

    if (result.ok) {
      setOpen(false);
      onStatusChange(productId, "archived");
      showToast("Product archived — it's no longer visible in the marketplace.");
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
            <DialogTitle>Archive this product?</DialogTitle>
            <DialogDescription>
              Your product will no longer appear in the public marketplace. You can restore it from
              My Listings any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={handleConfirm} disabled={pending}>
              {pending ? "Archiving…" : "Archive Product"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function RestoreProductButton({ productId, onStatusChange }: LifecycleActionProps) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleConfirm() {
    setPending(true);
    const result = await restoreProductAction(productId);
    setPending(false);

    if (result.ok) {
      setOpen(false);
      onStatusChange(productId, "published");
      showToast("Product restored — it's live in the marketplace again.");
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
            <DialogTitle>Restore product?</DialogTitle>
            <DialogDescription>Your product will become visible in the marketplace again.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="button" onClick={handleConfirm} disabled={pending}>
              {pending ? "Restoring…" : "Restore Product"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
