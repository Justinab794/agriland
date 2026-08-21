"use server";

import type {
  GetOrCreateConversationResult,
  MarkConversationReadResult,
  SendMessageResult,
} from "@/lib/messaging/action-state";
import {
  createConversation,
  createMessage,
  findConversationForListingAndBuyer,
  getConversation,
  markMessagesRead,
  touchConversationLastMessageAt,
} from "@/lib/messaging/queries";
import { getListingById } from "@/lib/listings/queries";
import { getAuthUser } from "@/lib/supabase/auth";

const MIN_BODY_LENGTH = 1;
const MAX_BODY_LENGTH = 4000;

/**
 * Server Actions for messaging (Phase 3B-2). Each function is
 * self-authenticating via `getAuthUser()` and resolves every identity field
 * (buyer/owner/sender) server-side — none of it is ever accepted as a
 * parameter from the caller. `src/lib/messaging/queries.ts` performs the
 * actual reads/writes under RLS, which independently re-verifies everything
 * asserted here (see the migration); this file is the orchestration layer,
 * not the security boundary.
 *
 * No UI calls any of this yet.
 */

/**
 * Returns the buyer's existing conversation about this listing, or creates
 * one. `ownerId` is never taken from the caller — it's derived from the
 * real listing row. Self-messaging (the signed-in user is the listing's own
 * owner) is rejected before any insert is attempted.
 */
export async function getOrCreateConversationForListing(
  listingId: string,
): Promise<GetOrCreateConversationResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in to message a listing owner." };
  }

  const listing = await getListingById(listingId);
  if (!listing) {
    return { ok: false, message: "Listing not found." };
  }
  if (listing.ownerId === user.id) {
    return { ok: false, message: "You can't message yourself about your own listing." };
  }

  const existing = await findConversationForListingAndBuyer(listingId, user.id);
  if (existing) {
    return { ok: true, conversation: existing };
  }

  try {
    const conversation = await createConversation({
      listingId,
      buyerId: user.id,
      ownerId: listing.ownerId,
    });
    return { ok: true, conversation };
  } catch (error) {
    console.error("getOrCreateConversationForListing failed", error);
    return { ok: false, message: "Something went wrong starting this conversation. Please try again." };
  }
}

/**
 * Sends a message into an existing conversation. `senderId` is always the
 * authenticated user — never a client-submitted field. Membership is
 * verified by re-reading the conversation through RLS: a non-participant
 * gets `null` back from `getConversation`, which is treated as "not a
 * member" without ever needing an explicit membership query.
 */
export async function sendMessage(conversationId: string, body: string): Promise<SendMessageResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in to send a message." };
  }

  const trimmedBody = body.trim();
  if (trimmedBody.length < MIN_BODY_LENGTH || trimmedBody.length > MAX_BODY_LENGTH) {
    return { ok: false, message: `Message must be between ${MIN_BODY_LENGTH} and ${MAX_BODY_LENGTH} characters.` };
  }

  const conversation = await getConversation(conversationId);
  if (!conversation || (conversation.buyerId !== user.id && conversation.ownerId !== user.id)) {
    return { ok: false, message: "Conversation not found." };
  }

  try {
    const message = await createMessage({ conversationId, senderId: user.id, body: trimmedBody });
    await touchConversationLastMessageAt(conversationId);
    return { ok: true, message };
  } catch (error) {
    console.error("sendMessage failed", error);
    return { ok: false, message: "Something went wrong sending your message. Please try again." };
  }
}

/** Marks the other participant's messages in a conversation as read, once membership is verified. */
export async function markConversationMessagesRead(
  conversationId: string,
): Promise<MarkConversationReadResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }

  const conversation = await getConversation(conversationId);
  if (!conversation || (conversation.buyerId !== user.id && conversation.ownerId !== user.id)) {
    return { ok: false, message: "Conversation not found." };
  }

  try {
    await markMessagesRead(conversationId, user.id);
    return { ok: true };
  } catch (error) {
    console.error("markConversationMessagesRead failed", error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}
