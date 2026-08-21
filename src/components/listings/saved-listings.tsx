"use client";

import Link from "next/link";

import { realListingToCardView } from "@/lib/listings/card-view";
import { ListingGrid } from "@/components/listings/listing-grid";
import { buttonVariants } from "@/components/ui/button";
import { useBookmarks } from "@/lib/listings/bookmarks-store";
import type { ListingRecordWithImages } from "@/lib/listings/queries";
import { cn } from "@/lib/utils";

/**
 * Real saved listings (Phase 2D) — `savedListings` is server-fetched from
 * `public.saved_listings` (see `src/app/saved/page.tsx`), already scoped to
 * the current user and to `status = 'published'`. Still filters reactively
 * through `useBookmarks().isBookmarked()` (keyed by listing id, same store
 * `BookmarkButton` writes to) so unsaving a listing from this page removes
 * its card immediately, without a full page reload.
 */
export function SavedListings({
  savedListings,
  isAuthenticated,
}: {
  savedListings: ListingRecordWithImages[];
  isAuthenticated: boolean;
}) {
  const { isBookmarked, loaded } = useBookmarks();
  // Trust the server-fetched (authoritative) list until the client store's
  // own fetch resolves — otherwise this would flash "no saved listings" on
  // every load, since the store starts empty before its effect runs.
  const stillSaved = savedListings.filter((listing) => !loaded || isBookmarked(listing.id));

  if (stillSaved.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border py-16 text-center text-muted-foreground">
        <p>No saved listings yet.</p>
        <Link href="/listings" className={cn(buttonVariants({ variant: "outline" }))}>
          Browse Listings
        </Link>
      </div>
    );
  }

  return (
    <ListingGrid
      listings={stillSaved.map(realListingToCardView)}
      isAuthenticated={isAuthenticated}
    />
  );
}
