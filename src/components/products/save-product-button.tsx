"use client";

import { Heart } from "lucide-react";
import type { MouseEvent } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { useSavedProducts } from "@/lib/products/saved-products-store";
import { cn } from "@/lib/utils";

/** Save/unsave a product — mirrors `BookmarkButton` (`src/components/listings/bookmark-button.tsx`) exactly, against `useSavedProducts()` instead of `useBookmarks()`. */
export function SaveProductButton({
  productId,
  isAuthenticated,
  size = "icon-sm",
  className,
}: {
  productId: string;
  isAuthenticated: boolean;
  size?: "icon-sm" | "icon" | "icon-lg";
  className?: string;
}) {
  const { isSaved, toggleSaved, isPending } = useSavedProducts();
  const requireAuth = useRequireAuth();
  const { showToast } = useToast();
  const saved = isSaved(productId);
  const pending = isPending(productId);

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    // Save sits over/near the card's own link — never let this bubble into
    // a card-level click and trigger navigation.
    event.preventDefault();
    event.stopPropagation();
    requireAuth(
      isAuthenticated,
      () => {
        toggleSaved(productId)
          .then((nowSaved) => {
            showToast(nowSaved ? "Saved to your products." : "Removed from your products.");
          })
          .catch((error: unknown) => {
            showToast(error instanceof Error ? error.message : "Something went wrong.");
          });
      },
      { type: "save-product", listingSlug: productId },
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
      aria-label={saved ? "Remove from saved products" : "Save this product"}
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
