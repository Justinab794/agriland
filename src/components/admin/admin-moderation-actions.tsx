"use client";

import { Archive, ShieldOff, RotateCcw, Trash2 } from "lucide-react";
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

type AdminActionResult = { ok: true } | { ok: false; message: string };
type ContentStatus = "draft" | "pending" | "published" | "rejected" | "archived";

/**
 * Shared Archive/Hide/Restore/Delete controls for the admin Land/Products/
 * Equipment & Services managers (Pre-Launch Admin Foundation, Part 3) — one
 * implementation instead of tripling the same button/confirm-dialog wiring
 * across three otherwise-identical managers. `onArchive`/`onRestore`/
 * `onHide`/`onDelete` are always one of the `adminXAction` Server Actions
 * from `src/lib/admin/{land,product,equipment-service}-actions.ts`, each of
 * which independently re-verifies admin status server-side — this
 * component only orchestrates the click/confirm/toast UI around them.
 *
 * Archive and Hide both reuse the existing `status` enum (`archived` for
 * owner-style unpublish, `rejected` for moderation-style takedown) rather
 * than a new column — both are shown as a direct one-click action (no
 * confirm dialog: this is a trusted internal tool, and both are fully
 * reversible via Restore). Delete is the one irreversible action here, so
 * it's the only one gated behind a confirmation dialog.
 */
export function AdminModerationActions({
  id,
  status,
  itemLabel,
  onArchive,
  onRestore,
  onHide,
  onDelete,
  onStatusChange,
  onDeleted,
}: {
  id: string;
  status: ContentStatus;
  itemLabel: string;
  onArchive: (id: string) => Promise<AdminActionResult>;
  onRestore: (id: string) => Promise<AdminActionResult>;
  onHide: (id: string) => Promise<AdminActionResult>;
  onDelete: (id: string) => Promise<AdminActionResult>;
  onStatusChange: (id: string, status: ContentStatus) => void;
  onDeleted: (id: string) => void;
}) {
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  async function run(action: (id: string) => Promise<AdminActionResult>, nextStatus: ContentStatus, verb: string) {
    setPending(true);
    const result = await action(id);
    setPending(false);
    if (result.ok) {
      onStatusChange(id, nextStatus);
      showToast(`${itemLabel} ${verb}.`);
    } else {
      showToast(result.message);
    }
  }

  async function handleDelete() {
    setPending(true);
    const result = await onDelete(id);
    setPending(false);
    if (result.ok) {
      setDeleteOpen(false);
      onDeleted(id);
      showToast(`${itemLabel} permanently deleted.`);
    } else {
      showToast(result.message);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      {status !== "archived" && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={pending}
          onClick={() => run(onArchive, "archived", "archived")}
          className="text-muted-foreground"
          aria-label={`Archive ${itemLabel.toLowerCase()}`}
          title="Archive"
        >
          <Archive className="size-3.5" aria-hidden="true" />
        </Button>
      )}
      {status !== "rejected" && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={pending}
          onClick={() => run(onHide, "rejected", "hidden")}
          className="text-muted-foreground"
          aria-label={`Hide ${itemLabel.toLowerCase()}`}
          title="Hide"
        >
          <ShieldOff className="size-3.5" aria-hidden="true" />
        </Button>
      )}
      {(status === "archived" || status === "rejected") && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={pending}
          onClick={() => run(onRestore, "published", "restored")}
          className="text-muted-foreground"
          aria-label={`Restore ${itemLabel.toLowerCase()}`}
          title="Restore"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
        </Button>
      )}

      <Button
        type="button"
        variant="destructive"
        size="icon-sm"
        disabled={pending}
        onClick={() => setDeleteOpen(true)}
        aria-label={`Permanently delete ${itemLabel.toLowerCase()}`}
        title="Delete permanently"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
      </Button>

      <Dialog open={deleteOpen} onOpenChange={(next) => !pending && setDeleteOpen(next)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Permanently delete this {itemLabel.toLowerCase()}?</DialogTitle>
            <DialogDescription>
              This can&apos;t be undone. Its photos and database record will be removed
              entirely — this is different from Archive/Hide, which can be reversed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={handleDelete} disabled={pending}>
              {pending ? "Deleting…" : "Delete Permanently"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
