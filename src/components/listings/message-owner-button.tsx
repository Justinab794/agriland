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
 * Auth production-readiness batch (audit §8A): now wires a
 * `"message-owner"` `pendingAction` into `useRequireAuth`, so a
 * signed-out visitor who clicks this, logs in, and is redirected back no
 * longer has to click "Message Owner" a second time —
 * `ResumePendingAction` (already mounted on this page via
 * `ContactOwnerDialog`, see its own doc comment) completes the exact same
 * `getOrCreateConversationForListing` + navigate sequence on their
 * behalf. Safe to add without touching `ResumePendingAction`'s existing
 * bookmark/reveal-phone/contact-owner handling: each pending-action type
 * is handled by its own independent branch there, not a shared one.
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
    requireAuth(isAuthenticated, () => void startConversation(), {
      type: "message-owner",
      listingSlug: listingId,
    });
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
