"use client";

import { Archive } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type MouseEvent } from "react";

import { archiveListingAction } from "@/lib/listings/actions";
import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";

/**
 * Minimal listing-management action (Phase 2D): unpublish a listing the
 * caller owns. Two-click confirm (no `AlertDialog` primitive exists in
 * `components/ui/` yet, and adding one is out of scope for "the minimum
 * safe management foundation") — first click arms it, a second click within
 * a few seconds confirms. No edit/re-publish/delete UI; see the Phase 2D
 * report for what's intentionally left for a later phase.
 */
export function ArchiveListingButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleClick(event: MouseEvent<HTMLButtonElement>) {
    // Sits inside a row that also contains a Link to the listing.
    event.preventDefault();
    event.stopPropagation();

    if (!confirming) {
      setConfirming(true);
      window.setTimeout(() => setConfirming(false), 4000);
      return;
    }

    setPending(true);
    const result = await archiveListingAction(listingId);
    setPending(false);
    setConfirming(false);

    if (result.ok) {
      showToast("Listing unpublished.");
      router.refresh();
    } else {
      showToast(result.message);
    }
  }

  return (
    <Button
      type="button"
      variant={confirming ? "destructive" : "ghost"}
      size="sm"
      onClick={handleClick}
      disabled={pending}
      className="shrink-0 gap-1.5"
    >
      <Archive className="size-3.5" aria-hidden="true" />
      {confirming ? "Confirm?" : "Unpublish"}
    </Button>
  );
}
