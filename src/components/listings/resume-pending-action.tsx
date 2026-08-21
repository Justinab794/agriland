"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import {
  readPendingActionFromSearchParams,
  RESUME_PARAM_NAME,
} from "@/lib/auth/pending-action";
import { useBookmarks } from "@/lib/listings/bookmarks-store";

/**
 * Mount on any page that can be the target of a gated action (bookmark,
 * reveal phone, contact owner). After the auth modal redirects back here
 * with `?resume=...` (see `useRequireAuth` / `appendResumeParam`), this
 * completes that action once and strips the query param so a refresh or
 * back-navigation can't repeat it.
 */
export function ResumePendingAction({
  onRevealPhone,
  onContactOwner,
}: {
  onRevealPhone?: () => void;
  onContactOwner?: () => void;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { showToast } = useToast();
  const handledQueryRef = useRef<string | null>(null);

  useEffect(() => {
    const query = searchParams.toString();
    if (handledQueryRef.current === query) return;

    const pending = readPendingActionFromSearchParams(searchParams);
    if (!pending) return;
    handledQueryRef.current = query;

    if (pending.type === "bookmark" && pending.listingSlug) {
      if (!isBookmarked(pending.listingSlug)) {
        toggleBookmark(pending.listingSlug)
          .then(() => showToast("Saved to your properties."))
          .catch((error: unknown) => {
            showToast(error instanceof Error ? error.message : "Something went wrong.");
          });
      } else {
        showToast("Saved to your properties.");
      }
    } else if (pending.type === "reveal-phone") {
      onRevealPhone?.();
    } else if (pending.type === "contact-owner") {
      onContactOwner?.();
    }

    const nextParams = new URLSearchParams(query);
    nextParams.delete(RESUME_PARAM_NAME);
    const nextQuery = nextParams.toString();
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname);
  }, [
    searchParams,
    pathname,
    router,
    isBookmarked,
    toggleBookmark,
    showToast,
    onRevealPhone,
    onContactOwner,
  ]);

  return null;
}
