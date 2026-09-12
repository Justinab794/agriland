"use server";

import { isUserSuspended } from "@/lib/admin/queries";
import type {
  DeleteMessageResult,
  GetOrCreateConversationResult,
  MarkConversationReadResult,
  SendMessageResult,
} from "@/lib/messaging/action-state";
import {
  createConversation,
  createMessage,
  deleteMessageRow,
  findConversationBetweenUsers,
  getConversation,
  isListingOwnedByParticipant,
  markMessagesRead,
  touchConversationLastMessageAt,
} from "@/lib/messaging/queries";
import { getEquipmentServiceById } from "@/lib/equipment-services/queries";
import { getListingById } from "@/lib/listings/queries";
import { getProductById } from "@/lib/products/queries";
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
 * Returns the caller's existing conversation with this listing's owner, or
 * creates one — still keyed off a `listingId` so the owner can be
 * resolved (and self-messaging rejected) server-side, but the lookup/
 * creation itself is by the two participants, not the listing (see
 * `findConversationBetweenUsers`/`createConversation`'s own doc comments —
 * this is the "unify conversations by participant pair" fix). `ownerId` is
 * never taken from the caller — it's derived from the real listing row.
 * Deliberately never sends a message itself: opening/reusing a
 * conversation from a listing must never auto-post anything just because
 * the user arrived via a different property than last time.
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

  const existing = await findConversationBetweenUsers(user.id, listing.ownerId);
  if (existing) {
    return { ok: true, conversation: existing };
  }

  try {
    const conversation = await createConversation({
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
 * Product-marketplace analogue of `getOrCreateConversationForListing` above
 * — same shape exactly, resolving the vendor from a real `products` row
 * instead of a `listings` row. Reuses the identical, listing-agnostic
 * `findConversationBetweenUsers`/`createConversation` helpers, so a buyer
 * who already has a conversation with this vendor (started from a
 * different product, or even from a land listing) lands in that same
 * thread — the intended WhatsApp-style behavior the messaging system was
 * redesigned for (see the "unify conversations by participant pair"
 * migration). Deliberately does not send a message itself, same reasoning
 * as the listing version.
 *
 * Scope note (Agri Products & Prices UX revision): this only creates/opens
 * the conversation. It does not yet tag the resulting thread or any message
 * sent into it with `product_id` — doing that end-to-end would also require
 * threading a product context through the existing message composer
 * (`sendMessage`/the conversation page), which this batch deliberately
 * leaves untouched rather than redesigning. `messages.product_id` (see the
 * foundation migration) is ready for that follow-up; this function only
 * uses the product row to resolve who the vendor is.
 */
export async function getOrCreateConversationForProduct(
  productId: string,
): Promise<GetOrCreateConversationResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in to message a vendor." };
  }

  const product = await getProductById(productId);
  if (!product) {
    return { ok: false, message: "Product not found." };
  }
  if (product.vendorId === user.id) {
    return { ok: false, message: "You can't message yourself about your own product." };
  }

  const existing = await findConversationBetweenUsers(user.id, product.vendorId);
  if (existing) {
    return { ok: true, conversation: existing };
  }

  try {
    const conversation = await createConversation({
      buyerId: user.id,
      ownerId: product.vendorId,
    });
    return { ok: true, conversation };
  } catch (error) {
    console.error("getOrCreateConversationForProduct failed", error);
    return { ok: false, message: "Something went wrong starting this conversation. Please try again." };
  }
}

/**
 * Equipment & Services analogue of `getOrCreateConversationForProduct`
 * above — same shape exactly, resolving the owner from a real
 * `equipment_services` row instead of a `products` row. Reuses the
 * identical, listing-agnostic `findConversationBetweenUsers`/
 * `createConversation` helpers, so a buyer who already has a conversation
 * with this owner (started from a different equipment listing, a service,
 * a product, or even a land listing) lands in that same thread — the one
 * conversation-per-participant-pair behavior this messaging system was
 * redesigned for. Deliberately does not send a message itself, same
 * reasoning as the product/listing versions, and does not yet tag the
 * resulting thread or any message sent into it with
 * `equipment_service_id` — same scope limit as `getOrCreateConversationForProduct`.
 */
export async function getOrCreateConversationForEquipmentService(
  listingId: string,
): Promise<GetOrCreateConversationResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in to message an owner." };
  }

  const listing = await getEquipmentServiceById(listingId);
  if (!listing) {
    return { ok: false, message: "Listing not found." };
  }
  if (listing.ownerId === user.id) {
    return { ok: false, message: "You can't message yourself about your own listing." };
  }

  const existing = await findConversationBetweenUsers(user.id, listing.ownerId);
  if (existing) {
    return { ok: true, conversation: existing };
  }

  try {
    const conversation = await createConversation({
      buyerId: user.id,
      ownerId: listing.ownerId,
    });
    return { ok: true, conversation };
  } catch (error) {
    console.error("getOrCreateConversationForEquipmentService failed", error);
    return { ok: false, message: "Something went wrong starting this conversation. Please try again." };
  }
}

/**
 * Sends a message into an existing conversation. `senderId` is always the
 * authenticated user — never a client-submitted field. Membership is
 * verified by re-reading the conversation through RLS: a non-participant
 * gets `null` back from `getConversation`, which is treated as "not a
 * member" without ever needing an explicit membership query.
 *
 * `listingId` is optional context: when the composer knows which property
 * this message is about (the user arrived at this conversation via that
 * listing's "Message Owner" — see the `listingId` query param read by
 * `src/app/messages/[conversationId]/page.tsx`), it's attached to the
 * message; otherwise the message is sent with no property context, which
 * is a normal, allowed state.
 *
 * Security correction: `listingId`, when given, is now verified — not just
 * relied on via the `messages.listing_id` foreign key (which only
 * guarantees it's *a* real listing, not a *relevant* one). It must belong
 * to one of this exact conversation's two participants (checked with
 * `isListingOwnedByParticipant`, against the conversation this function
 * already loaded and verified membership for — never trusted from the
 * client, and never re-derived from the listing itself, since the
 * listing's owner alone says nothing about who's allowed to send into this
 * conversation). A listing belonging to some unrelated third party is
 * rejected outright, with a clear error, rather than silently dropped —
 * this can't happen from the normal "Message Owner" flow, so surfacing it
 * plainly is more honest than quietly stripping it. This has no bearing on
 * *conversation* authorization either way (see the migration's own comment
 * on the messages INSERT policy) — it only ever prevented a message being
 * mislabeled with the wrong property context.
 */
export async function sendMessage(
  conversationId: string,
  body: string,
  listingId?: string | null,
): Promise<SendMessageResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in to send a message." };
  }
  if (await isUserSuspended(user.id)) {
    return { ok: false, message: "Your account is currently suspended from sending messages." };
  }

  const trimmedBody = body.trim();
  if (trimmedBody.length < MIN_BODY_LENGTH || trimmedBody.length > MAX_BODY_LENGTH) {
    return { ok: false, message: `Message must be between ${MIN_BODY_LENGTH} and ${MAX_BODY_LENGTH} characters.` };
  }

  const conversation = await getConversation(conversationId);
  if (!conversation || (conversation.buyerId !== user.id && conversation.ownerId !== user.id)) {
    return { ok: false, message: "Conversation not found." };
  }

  let validatedListingId: string | null = null;
  if (listingId) {
    const listing = await getListingById(listingId);
    if (!listing) {
      return { ok: false, message: "That listing could not be found." };
    }
    if (!isListingOwnedByParticipant(conversation, listing.ownerId)) {
      return {
        ok: false,
        message: "That listing doesn't belong to either participant in this conversation.",
      };
    }
    validatedListingId = listing.id;
  }

  try {
    const message = await createMessage({
      conversationId,
      senderId: user.id,
      body: trimmedBody,
      listingId: validatedListingId,
    });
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

/**
 * Deletes one message. There is no `senderId` parameter anywhere in this
 * signature — the only identity involved is the authenticated caller, so
 * there is no client-supplied value that could be spoofed to target another
 * participant's message. `deleteMessageRow`'s RLS-backed
 * `sender_id = auth.uid()` check is the actual authorization boundary; the
 * `deleted` flag it returns is what lets this distinguish "deleted" from
 * "blocked" (see that function's own comment) instead of reporting success
 * for a delete RLS silently rejected.
 */
export async function deleteMessage(messageId: string): Promise<DeleteMessageResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in to delete a message." };
  }
  if (!messageId) {
    return { ok: false, message: "Message not found." };
  }

  try {
    const deleted = await deleteMessageRow(messageId);
    if (!deleted) {
      return { ok: false, message: "You can only delete your own messages." };
    }
    return { ok: true };
  } catch (error) {
    console.error("deleteMessage failed", error);
    return { ok: false, message: "Something went wrong deleting your message. Please try again." };
  }
}
