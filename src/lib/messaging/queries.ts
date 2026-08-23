import type {
  Conversation,
  ConversationWithListingTitle,
  Message,
} from "@/lib/messaging/types";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Data-access layer for `public.conversations` / `public.messages`
 * (Phase 3B-2). Follows the same convention as `src/lib/listings/queries.ts`
 * / `src/lib/reports/queries.ts`: plain, RLS-respecting functions that take
 * already-resolved ids as explicit parameters rather than calling
 * `getAuthUser()` themselves — identity resolution and orchestration live
 * one layer up, in `src/lib/messaging/actions.ts`. RLS (see the migration)
 * is the actual authorization boundary; every export here is only ever as
 * safe as the policies on those two tables.
 *
 * No UI calls any of this yet — see the Phase 3B-2 report.
 */

type ConversationRow = Database["public"]["Tables"]["conversations"]["Row"];
type MessageRow = Database["public"]["Tables"]["messages"]["Row"];

function mapConversationRow(row: ConversationRow): Conversation {
  return {
    id: row.id,
    listingId: row.listing_id,
    buyerId: row.buyer_id,
    ownerId: row.owner_id,
    createdAt: row.created_at,
    lastMessageAt: row.last_message_at,
  };
}

function mapMessageRow(row: MessageRow): Message {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    body: row.body,
    createdAt: row.created_at,
    readAt: row.read_at,
  };
}

/**
 * The existing conversation for this (listing, buyer) pair, if one already
 * exists — the UNIQUE(listing_id, buyer_id) constraint guarantees at most
 * one match. Used by `getOrCreateConversationForListing` before deciding
 * whether to insert a new row.
 */
export async function findConversationForListingAndBuyer(
  listingId: string,
  buyerId: string,
): Promise<Conversation | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversations")
    .select()
    .eq("listing_id", listingId)
    .eq("buyer_id", buyerId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapConversationRow(data) : null;
}

/**
 * Creates a conversation. RLS independently re-verifies that `ownerId`
 * genuinely matches the real, published listing's owner — this function
 * does not itself look anything up; the caller
 * (`getOrCreateConversationForListing`) is responsible for resolving
 * `ownerId` from a real listing row, never from client input.
 */
export async function createConversation(input: {
  listingId: string;
  buyerId: string;
  ownerId: string;
}): Promise<Conversation> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversations")
    .insert({ listing_id: input.listingId, buyer_id: input.buyerId, owner_id: input.ownerId })
    .select()
    .single();
  if (error) throw error;
  return mapConversationRow(data);
}

/** A single conversation by id. RLS means a caller only ever gets it back if they're a participant — a `null` result doubles as the membership check for callers in `actions.ts`. */
export async function getConversation(conversationId: string): Promise<Conversation | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversations")
    .select()
    .eq("id", conversationId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapConversationRow(data) : null;
}

/**
 * Every conversation `userId` is a participant in (as buyer OR owner),
 * newest-activity first, with each listing's title attached. Two queries
 * total (conversations, then listing titles `in (...)`), never one request
 * per conversation — same pattern as `getEnquiriesForOwner`.
 */
export async function getUserConversations(
  userId: string,
): Promise<ConversationWithListingTitle[]> {
  const supabase = await createClient();
  const { data: conversationRows, error } = await supabase
    .from("conversations")
    .select()
    .or(`buyer_id.eq.${userId},owner_id.eq.${userId}`)
    .order("last_message_at", { ascending: false });
  if (error) throw error;
  if (conversationRows.length === 0) return [];

  const listingIds = Array.from(new Set(conversationRows.map((row) => row.listing_id)));
  const { data: listingRows, error: listingsError } = await supabase
    .from("listings")
    .select("id, title")
    .in("id", listingIds);
  if (listingsError) throw listingsError;

  const titleByListingId = new Map(listingRows.map((row) => [row.id, row.title]));
  return conversationRows.map((row) => ({
    ...mapConversationRow(row),
    listingTitle: titleByListingId.get(row.listing_id) ?? "Listing",
  }));
}

/** Sets `last_message_at` on a conversation to now — called after a message is successfully inserted. */
export async function touchConversationLastMessageAt(conversationId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("conversations")
    .update({ last_message_at: new Date().toISOString() })
    .eq("id", conversationId);
  if (error) throw error;
}

/** All messages in a conversation, chronological. RLS scopes this to participants only. */
export async function getConversationMessages(conversationId: string): Promise<Message[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .select()
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data.map(mapMessageRow);
}

/**
 * Inserts a message. RLS independently re-verifies `senderId = auth.uid()`
 * and that the caller is a participant in `conversationId` — this function
 * does not itself check membership; the caller (`sendMessage` in
 * `actions.ts`) resolves and verifies both before calling this.
 */
export async function createMessage(input: {
  conversationId: string;
  senderId: string;
  body: string;
}): Promise<Message> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .insert({ conversation_id: input.conversationId, sender_id: input.senderId, body: input.body })
    .select()
    .single();
  if (error) throw error;
  return mapMessageRow(data);
}

/**
 * Marks every not-yet-read message in a conversation that the given reader
 * did NOT send as read (i.e. "mark the other participant's messages
 * read" — marking your own sent messages read has no meaning and is left
 * alone). RLS still requires the reader to be a participant in the
 * conversation at all.
 */
export async function markMessagesRead(conversationId: string, readerId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .neq("sender_id", readerId)
    .is("read_at", null);
  if (error) throw error;
}

/**
 * Unread message counts for `userId`, across every conversation they
 * participate in — total, and broken down per conversation. "Unread" means
 * `read_at is null` and sent by the *other* participant (`sender_id !=
 * userId`); a user's own unread-to-others messages never count. Membership
 * ("is this actually one of my conversations") is not re-checked here: the
 * existing `messages` SELECT RLS policy already restricts every row this
 * query can see to conversations `userId` is a participant in, the same way
 * every other read in this file relies on RLS rather than re-deriving it.
 */
export async function getUnreadMessageCounts(
  userId: string,
): Promise<{ total: number; byConversationId: Record<string, number> }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .select("conversation_id")
    .is("read_at", null)
    .neq("sender_id", userId);
  if (error) throw error;

  const byConversationId: Record<string, number> = {};
  for (const row of data) {
    byConversationId[row.conversation_id] = (byConversationId[row.conversation_id] ?? 0) + 1;
  }
  return { total: data.length, byConversationId };
}

/**
 * Deletes one message, returning whether a row was actually removed. RLS
 * (`sender_id = auth.uid()`, see
 * 20260825000000_allow_own_message_deletion.sql) independently re-verifies
 * ownership — this function does not itself check `sender_id`, the same
 * pattern as every other write in this file trusting RLS as the real
 * authorization boundary.
 *
 * Requesting the deleted row back via `.select()` matters here specifically:
 * a DELETE that matches zero rows (because RLS silently excluded a row that
 * isn't the caller's own, or because the id doesn't exist) is not a
 * Postgrest error — without checking the returned row, a blocked delete
 * attempt and a real one would be indistinguishable, and the caller
 * (`deleteMessage` in actions.ts) needs to tell them apart to report an
 * honest result rather than a false "deleted" for an unauthorized attempt.
 */
export async function deleteMessageRow(messageId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .delete()
    .eq("id", messageId)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}
