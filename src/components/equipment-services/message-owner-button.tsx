"use client";

import { MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { getOrCreateConversationForEquipmentService } from "@/lib/messaging/actions";

/**
 * Equipment & Services analogue of `MessageVendorButton` — same shape
 * exactly, calling `getOrCreateConversationForEquipmentService` instead.
 * Wired into the same pending-action resume mechanism via the
 * `"message-equipment-service"` type (see `ResumePendingAction`).
 *
 * Real, working messaging — opens/creates the one conversation this buyer
 * already has (or will have) with this owner, exactly the same thread
 * regardless of which equipment/service/product/listing they contacted
 * them about (see the migration's own comment on the conversations INSERT
 * policy).
 */
export function MessageOwnerButton({
  listingId,
  isAuthenticated,
  variant = "outline",
}: {
  listingId: string;
  isAuthenticated: boolean;
  variant?: "outline" | "default";
}) {
  const requireAuth = useRequireAuth();
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);

  async function startConversation() {
    setPending(true);
    const result = await getOrCreateConversationForEquipmentService(listingId);
    if (result.ok) {
      router.push(`/messages/${result.conversation.id}`);
    } else {
      setPending(false);
      showToast(result.message);
    }
  }

  function handleClick() {
    requireAuth(isAuthenticated, () => void startConversation(), {
      type: "message-equipment-service",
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
