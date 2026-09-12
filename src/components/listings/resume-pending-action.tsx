"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import {
  readPendingActionFromSearchParams,
  RESUME_PARAM_NAME,
} from "@/lib/auth/pending-action";
import { useSavedEquipmentServices } from "@/lib/equipment-services/saved-store";
import { useBookmarks } from "@/lib/listings/bookmarks-store";
import {
  getOrCreateConversationForEquipmentService,
  getOrCreateConversationForListing,
  getOrCreateConversationForProduct,
} from "@/lib/messaging/actions";
import { useSavedProducts } from "@/lib/products/saved-products-store";

/**
 * Mount on any page that can be the target of a gated action (bookmark,
 * reveal phone, contact owner, message owner, save product, message
 * vendor). After the auth modal redirects back here with `?resume=...` (see
 * `useRequireAuth` / `appendResumeParam`), this completes that action once
 * and strips the query param so a refresh or back-navigation can't repeat
 * it.
 *
 * "message-owner"/"message-vendor" are handled entirely self-contained,
 * unlike reveal-phone/contact-owner: they need no page-supplied callback
 * because there's no page-specific UI to open —
 * `getOrCreateConversationForListing`/`getOrCreateConversationForProduct` +
 * `router.push` to the resulting conversation is the exact same, complete
 * action `MessageOwnerButton`/`MessageVendorButton` themselves perform, just
 * triggered here instead. Because they navigate away rather than staying on
 * this page, they return early — skipping the param-stripping
 * `router.replace` below, which would otherwise race against (and be
 * redundant with) leaving the page entirely.
 *
 * "save-product" mirrors "bookmark" exactly, against the separate
 * `useSavedProducts()` store (a product id and a listing id are both plain
 * uuids with no reliable way to tell apart — see that store's own doc
 * comment for why it isn't merged with `useBookmarks()`).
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
  const { isSaved, toggleSaved } = useSavedProducts();
  const { isSaved: isEquipmentServiceSaved, toggleSaved: toggleEquipmentServiceSaved } =
    useSavedEquipmentServices();
  const { showToast } = useToast();
  const handledQueryRef = useRef<string | null>(null);

  useEffect(() => {
    const query = searchParams.toString();
    if (handledQueryRef.current === query) return;

    const pending = readPendingActionFromSearchParams(searchParams);
    if (!pending) return;
    handledQueryRef.current = query;

    if (pending.type === "message-owner" && pending.listingSlug) {
      const listingId = pending.listingSlug;
      getOrCreateConversationForListing(listingId)
        .then((result) => {
          if (result.ok) {
            router.push(`/messages/${result.conversation.id}?listingId=${listingId}`);
          } else {
            showToast(result.message);
          }
        })
        .catch((error: unknown) => {
          showToast(error instanceof Error ? error.message : "Something went wrong.");
        });
      return;
    }

    if (pending.type === "message-vendor" && pending.listingSlug) {
      const productId = pending.listingSlug;
      getOrCreateConversationForProduct(productId)
        .then((result) => {
          if (result.ok) {
            router.push(`/messages/${result.conversation.id}`);
          } else {
            showToast(result.message);
          }
        })
        .catch((error: unknown) => {
          showToast(error instanceof Error ? error.message : "Something went wrong.");
        });
      return;
    }

    if (pending.type === "message-equipment-service" && pending.listingSlug) {
      const listingId = pending.listingSlug;
      getOrCreateConversationForEquipmentService(listingId)
        .then((result) => {
          if (result.ok) {
            router.push(`/messages/${result.conversation.id}`);
          } else {
            showToast(result.message);
          }
        })
        .catch((error: unknown) => {
          showToast(error instanceof Error ? error.message : "Something went wrong.");
        });
      return;
    }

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
    } else if (pending.type === "save-product" && pending.listingSlug) {
      const productId = pending.listingSlug;
      if (!isSaved(productId)) {
        toggleSaved(productId)
          .then(() => showToast("Saved to your products."))
          .catch((error: unknown) => {
            showToast(error instanceof Error ? error.message : "Something went wrong.");
          });
      } else {
        showToast("Saved to your products.");
      }
    } else if (pending.type === "save-equipment-service" && pending.listingSlug) {
      const listingId = pending.listingSlug;
      if (!isEquipmentServiceSaved(listingId)) {
        toggleEquipmentServiceSaved(listingId)
          .then(() => showToast("Saved to your equipment/services."))
          .catch((error: unknown) => {
            showToast(error instanceof Error ? error.message : "Something went wrong.");
          });
      } else {
        showToast("Saved to your equipment/services.");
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
    isSaved,
    toggleSaved,
    isEquipmentServiceSaved,
    toggleEquipmentServiceSaved,
    showToast,
    onRevealPhone,
    onContactOwner,
  ]);

  return null;
}
