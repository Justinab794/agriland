"use client";

import { Heart, MessageCircle, Phone } from "lucide-react";
import { useState } from "react";

import { ResumePendingAction } from "@/components/listings/resume-pending-action";
import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { useBookmarks } from "@/lib/listings/bookmarks-store";
import type { ListingOwner } from "@/lib/listings/types";
import { cn } from "@/lib/utils";

export function ListingDetailActions({
  slug,
  owner,
  isAuthenticated,
}: {
  slug: string;
  owner: ListingOwner;
  isAuthenticated: boolean;
}) {
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const requireAuth = useRequireAuth();
  const { showToast } = useToast();
  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const bookmarked = isBookmarked(slug);

  function handleBookmark() {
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

  function handleRevealPhone() {
    requireAuth(isAuthenticated, () => setPhoneRevealed(true), {
      type: "reveal-phone",
      listingSlug: slug,
    });
  }

  function handleContactOwner() {
    requireAuth(isAuthenticated, () => setContactOpen(true), {
      type: "contact-owner",
      listingSlug: slug,
    });
  }

  return (
    <>
      {/* Resumes whichever gated action was interrupted by the auth modal. */}
      <ResumePendingAction
        onRevealPhone={() => setPhoneRevealed(true)}
        onContactOwner={() => setContactOpen(true)}
      />

      <div className="flex flex-col gap-3 rounded-xl border border-border/80 p-5">
        <div>
          <p className="text-sm text-muted-foreground">Listed by</p>
          <p className="font-medium text-foreground">{owner.name}</p>
        </div>

        {/* Desktop-only action buttons. On mobile these are intentionally
            hidden (not just visually — removed from layout) rather than left
            in normal flow: the fixed bottom bar below is `position: fixed`,
            so whenever this panel's normal-flow position happened to scroll
            under it, the fixed bar would sit on top and silently absorb taps
            meant for the buttons underneath. Hiding this copy on mobile
            leaves exactly one tappable copy of each action at any time. */}
        <div className="hidden flex-col gap-3 lg:flex">
          <Button type="button" onClick={handleContactOwner} className="w-full gap-1.5">
            <MessageCircle className="size-4" aria-hidden="true" />
            Contact Owner
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleRevealPhone}
            className="w-full gap-1.5"
          >
            <Phone className="size-4" aria-hidden="true" />
            {phoneRevealed ? owner.phone : "Reveal Phone Number"}
          </Button>

          <Button type="button" variant="ghost" onClick={handleBookmark} className="w-full gap-1.5">
            <Heart
              className={cn("size-4", bookmarked && "fill-destructive text-destructive")}
              aria-hidden="true"
            />
            {bookmarked ? "Saved to your properties" : "Bookmark this property"}
          </Button>
        </div>

        {/* Revealed info — always visible (informational, not a control), on
            both breakpoints, regardless of whether it was triggered by the
            desktop buttons above or the mobile sticky bar below. */}
        {phoneRevealed && (
          <div className="rounded-lg bg-muted p-3 text-sm lg:hidden">
            <p className="text-muted-foreground">Phone</p>
            <p className="font-medium text-foreground">{owner.phone}</p>
          </div>
        )}
        {contactOpen && (
          <div className="rounded-lg bg-muted p-3 text-sm">
            <p className="font-medium text-foreground">{owner.name}</p>
            <p className="text-muted-foreground">{owner.phone}</p>
          </div>
        )}
      </div>

      {/* Mobile sticky action bar — the only tappable copy of these actions
          on mobile (see note above). Bookmark, Reveal Phone, and Contact
          Owner all present, matching the desktop panel's three actions. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-border/80 bg-background/95 p-3 backdrop-blur-sm lg:hidden">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={handleBookmark}
          aria-label={bookmarked ? "Remove bookmark" : "Bookmark this property"}
        >
          <Heart
            className={cn("size-4", bookmarked && "fill-destructive text-destructive")}
            aria-hidden="true"
          />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={handleRevealPhone}
          aria-label="Reveal phone number"
        >
          <Phone className="size-4" aria-hidden="true" />
        </Button>
        <Button type="button" onClick={handleContactOwner} className="flex-1 gap-1.5">
          <MessageCircle className="size-4" aria-hidden="true" />
          Contact Owner
        </Button>
      </div>
    </>
  );
}
