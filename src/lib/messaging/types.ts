/**
 * Shapes of rows in `public.conversations` / `public.messages` (see
 * supabase/migrations/20260821220000_create_conversations_and_messages.sql
 * and 20260828000000_unify_conversations_by_participant_pair.sql).
 *
 * Phase 3B-2 backend/domain foundation, redesigned in the "unify
 * conversations by participant pair" batch: a conversation is now
 * identified by its two participants (buyer_id/owner_id, treated as an
 * unordered pair — see the migration's unique index), not by a listing.
 * This is a real two-way messaging system, distinct from
 * `public.enquiries` (the existing one-shot lead-record system, untouched
 * and still in active use — see `src/lib/listings/types.ts`'s `Enquiry`).
 */

export interface Conversation {
  id: string;
  /**
   * Deprecated/legacy — the single listing this conversation was
   * originally about, from before a conversation could span many
   * listings. `null` for every conversation created after the "unify
   * conversations by participant pair" batch. See `Message.listingId` for
   * the current, per-message property context.
   */
  listingId: string | null;
  buyerId: string;
  ownerId: string;
  createdAt: string;
  lastMessageAt: string;
}

/** A conversation plus display context for the inbox list view — the listing most recently referenced by any of its messages, and that latest message's own body, since a conversation can now span multiple listings and neither is a fixed property of the conversation itself. */
export interface ConversationWithContext extends Conversation {
  /** Title of the listing referenced by this conversation's most recent listing-tagged message, or `null` if none of its messages have one. */
  latestListingTitle: string | null;
  /** Body of this conversation's single most recent message, or `null` if it has none. */
  lastMessageBody: string | null;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  /** Which property (if any) this specific message is about — see the migration's own comment on `messages.listing_id`. */
  listingId: string | null;
}
