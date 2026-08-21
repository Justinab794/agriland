"use client";

import { Heart } from "lucide-react";
import type { MouseEvent } from "react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/feedback/toast-provider";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { useBookmarks } from "@/lib/listings/bookmarks-store";
import { cn } from "@/lib/utils";

export function BookmarkButton({
  slug,
  isAuthenticated,
  size = "icon-sm",
  className,
}: {
  slug: string;
  isAuthenticated: boolean;
  size?: "icon-sm" | "icon" | "icon-lg";
  className?: string;
}) {
  const { isBookmarked, toggleBookmark, isPending } = useBookmarks();
  const requireAuth = useRequireAuth();
  const { showToast } = useToast();
  const bookmarked = isBookmarked(slug);
  const pending = isPending(slug);

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    // Bookmark sits over/near the card's own link — never let this bubble
    // into a card-level click and trigger navigation.
    event.preventDefault();
    event.stopPropagation();
    requireAuth(
      isAuthenticated,
      () => {
        toggleBookmark(slug)
          .then((nowBookmarked) => {
            showToast(
              nowBookmarked ? "Saved to your properties." : "Removed from your properties.",
            );
          })
          .catch((error: unknown) => {
            showToast(error instanceof Error ? error.message : "Something went wrong.");
          });
      },
      { type: "bookmark", listingSlug: slug },
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      onClick={handleClick}
      disabled={pending}
      aria-pressed={bookmarked}
      aria-label={bookmarked ? "Remove bookmark" : "Bookmark this property"}
      className={cn(
        "size-9 touch-manipulation bg-background/90 backdrop-blur-sm sm:size-8",
        className,
      )}
    >
      <Heart
        className={cn(
          "size-4 transition-transform duration-150",
          pending && "animate-pulse",
          bookmarked
            ? "scale-110 fill-destructive text-destructive"
            : "text-foreground",
        )}
        aria-hidden="true"
      />
    </Button>
  );
}
