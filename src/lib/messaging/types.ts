/**
 * Shapes of rows in `public.conversations` / `public.messages` (see
 * supabase/migrations/20260821220000_create_conversations_and_messages.sql).
 *
 * Phase 3B-2: backend/domain foundation only — no UI consumes these types
 * yet. This is a real two-way messaging system, distinct from
 * `public.enquiries` (the existing one-shot lead-record system, untouched
 * and still in active use — see `src/lib/listings/types.ts`'s `Enquiry`).
 */

export interface Conversation {
  id: string;
  listingId: string;
  buyerId: string;
  ownerId: string;
  createdAt: string;
  lastMessageAt: string;
}

/** A conversation with its listing's title attached, for a future inbox-style list view — mirrors `EnquiryWithListingTitle`'s exact shape/purpose. */
export interface ConversationWithListingTitle extends Conversation {
  listingTitle: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  readAt: string | null;
}
