"use client";

import { Heart } from "lucide-react";
import type { MouseEvent } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import { useSavedEquipmentServices } from "@/lib/equipment-services/saved-store";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { cn } from "@/lib/utils";

/** Save/unsave an equipment/service listing — mirrors `SaveProductButton` exactly, against `useSavedEquipmentServices()` instead of `useSavedProducts()`. */
export function SaveEquipmentServiceButton({
  listingId,
  isAuthenticated,
  size = "icon-sm",
  className,
}: {
  listingId: string;
  isAuthenticated: boolean;
  size?: "icon-sm" | "icon" | "icon-lg";
  className?: string;
}) {
  const { isSaved, toggleSaved, isPending } = useSavedEquipmentServices();
  const requireAuth = useRequireAuth();
  const { showToast } = useToast();
  const saved = isSaved(listingId);
  const pending = isPending(listingId);

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    // Save sits over/near the card's own link — never let this bubble into
    // a card-level click and trigger navigation.
    event.preventDefault();
    event.stopPropagation();
    requireAuth(
      isAuthenticated,
      () => {
        toggleSaved(listingId)
          .then((nowSaved) => {
            showToast(nowSaved ? "Saved to your equipment/services." : "Removed from your saved items.");
          })
          .catch((error: unknown) => {
            showToast(error instanceof Error ? error.message : "Something went wrong.");
          });
      },
      { type: "save-equipment-service", listingSlug: listingId },
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      onClick={handleClick}
      disabled={pending}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved" : "Save this listing"}
      className={cn(
        "size-9 touch-manipulation bg-background/90 backdrop-blur-sm sm:size-8",
        className,
      )}
    >
      <Heart
        className={cn(
          "size-4 transition-transform duration-150",
          pending && "animate-pulse",
          saved ? "scale-110 fill-destructive text-destructive" : "text-foreground",
        )}
        aria-hidden="true"
      />
    </Button>
  );
}
