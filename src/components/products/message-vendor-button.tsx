"use client";

import { MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { getOrCreateConversationForProduct } from "@/lib/messaging/actions";

/**
 * Product-marketplace analogue of `MessageOwnerButton`
 * (`src/components/listings/message-owner-button.tsx`) — same shape
 * exactly, calling `getOrCreateConversationForProduct` instead. Wired into
 * the same pending-action resume mechanism via the `"message-vendor"` type
 * (see `ResumePendingAction`), so a signed-out visitor who clicks this,
 * logs in, and is redirected back doesn't have to click again.
 *
 * Scope note: opens/creates a real conversation with the vendor and
 * navigates there — this is real, working messaging, not a placeholder.
 * What it does NOT yet do is tag that conversation or any message sent
 * into it with this specific product (`messages.product_id`) — wiring that
 * would also require threading product context through the existing
 * message composer, which this batch deliberately leaves untouched (see
 * `getOrCreateConversationForProduct`'s own doc comment).
 */
export function MessageVendorButton({
  productId,
  isAuthenticated,
  variant = "outline",
}: {
  productId: string;
  isAuthenticated: boolean;
  variant?: "outline" | "default";
}) {
  const requireAuth = useRequireAuth();
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);

  async function startConversation() {
    setPending(true);
    const result = await getOrCreateConversationForProduct(productId);
    if (result.ok) {
      router.push(`/messages/${result.conversation.id}`);
    } else {
      setPending(false);
      showToast(result.message);
    }
  }

  function handleClick() {
    requireAuth(isAuthenticated, () => void startConversation(), {
      type: "message-vendor",
      listingSlug: productId,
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
      {pending ? "Starting conversation…" : "Message Vendor"}
    </Button>
  );
}
