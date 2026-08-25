"use client";

import { MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { getOrCreateConversationForListing } from "@/lib/messaging/actions";

/**
 * Starts (or resumes) a real Phase 3B two-way conversation with this
 * listing's owner. Calls the existing, unmodified
 * `getOrCreateConversationForListing` Server Action directly (same pattern
 * as `MessageThread` calling `sendMessage`) — no new database access, no new
 * RLS. Entirely separate from `ContactOwnerDialog`'s one-shot
 * `public.enquiries` lead form, which this does not replace or touch.
 *
 * Deliberately does not wire a `pendingAction` into `useRequireAuth` (unlike
 * bookmark/reveal-phone/contact-owner): those all share a single
 * `ResumePendingAction` instance already mounted by `ContactOwnerDialog` on
 * this page, and that component hard-codes its own bookmark-resume handling
 * regardless of which button triggered it. Mounting a second instance here
 * would make that shared logic run twice per page and double-fire the
 * bookmark toggle on resume — a regression to existing behavior, not worth
 * risking for one button. The cost is small and disclosed: a signed-out
 * visitor who clicks this is prompted to log in and, after a successful
 * login, needs to click "Message Owner" once more (the same as any
 * unwired action) rather than resuming automatically.
 */
export function MessageOwnerButton({
  listingId,
  isAuthenticated,
  variant = "outline",
}: {
  listingId: string;
  isAuthenticated: boolean;
  /** Visual only — every existing call site keeps the previous "outline" look. */
  variant?: "outline" | "default";
}) {
  const requireAuth = useRequireAuth();
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);

  async function startConversation() {
    setPending(true);
    const result = await getOrCreateConversationForListing(listingId);
    if (result.ok) {
      // The listingId query param is the "you arrived from this property"
      // context the conversation page reads (see
      // src/app/messages/[conversationId]/page.tsx) — it's what any
      // message sent during this visit gets tagged with, and what the
      // header shows as the current property context. Opening/reusing the
      // conversation itself never auto-sends anything just because that
      // context changed.
      router.push(`/messages/${result.conversation.id}?listingId=${listingId}`);
    } else {
      setPending(false);
      showToast(result.message);
    }
  }

  function handleClick() {
    requireAuth(isAuthenticated, () => void startConversation());
  }

  return (
    <Button
      type="button"
      variant={variant}
      onClick={handleClick}
      disabled={pending}
      className="w-full gap-1.5"
    >
      <MessageSquare className="size-4" aria-hidden="true" />
      {pending ? "Starting conversation…" : "Message Owner"}
    </Button>
  );
}
