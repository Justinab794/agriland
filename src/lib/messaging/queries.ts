import type {
  Conversation,
  ConversationWithContext,
  Message,
} from "@/lib/messaging/types";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Data-access layer for `public.conversations` / `public.messages`
 * (Phase 3B-2; redesigned in the "unify conversations by participant
 * pair" batch — see that migration's own comment). Follows the same
 * convention as `src/lib/listings/queries.ts` / `src/lib/reports/queries.ts`:
 * plain, RLS-respecting functions that take already-resolved ids as
 * explicit parameters rather than calling `getAuthUser()` themselves —
 * identity resolution and orchestration live one layer up, in
 * `src/lib/messaging/actions.ts`. RLS (see the migration) is the actual
 * authorization boundary; every export here is only ever as safe as the
 * policies on those two tables.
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

/**
 * Whether `listingOwnerId` is one of a conversation's two participants —
 * the only listings a message inside that conversation is ever allowed to
 * reference (security correction: neither participant should be able to
 * tag a message with a listing belonging to some unrelated third party,
 * even though doing so can't bypass conversation membership itself — see
 * `sendMessage`'s own doc comment). Pure, no DB access — both call sites
 * (`sendMessage`, and the conversation page's explicit-context
 * validation) already have the conversation and listing loaded.
 */
export function isListingOwnedByParticipant(
  conversation: Pick<Conversation, "buyerId" | "ownerId">,
  listingOwnerId: string,
): boolean {
  return listingOwnerId === conversation.buyerId || listingOwnerId === conversation.ownerId;
}

function mapMessageRow(row: MessageRow): Message {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    body: row.body,
    createdAt: row.created_at,
    readAt: row.read_at,
    listingId: row.listing_id,
  };
}

/**
 * The existing conversation between two specific users, if one already
 * exists — regardless of which of them is `buyer_id`/`owner_id` on that
 * row. A conversation's identity is now the unordered pair of its two
 * participants (see the migration's unique index on
 * `(least(buyer_id, owner_id), greatest(buyer_id, owner_id))`), not a
 * listing, so this checks both possible role orderings and that unique
 * index guarantees at most one row can ever match either way — safe to
 * use `.maybeSingle()`. Used by `getOrCreateConversationForListing` before
 * deciding whether to insert a new row.
 */
export async function findConversationBetweenUsers(
  userIdA: string,
  userIdB: string,
): Promise<Conversation | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversations")
    .select()
    .or(
      `and(buyer_id.eq.${userIdA},owner_id.eq.${userIdB}),and(buyer_id.eq.${userIdB},owner_id.eq.${userIdA})`,
    )
    .maybeSingle();
  if (error) throw error;
  return data ? mapConversationRow(data) : null;
}

/**
 * Creates a conversation between two people. RLS independently
 * re-verifies that `ownerId` genuinely owns at least one published
 * listing (see the migration) — this function does not itself look
 * anything up; the caller (`getOrCreateConversationForListing`) is
 * responsible for resolving `ownerId` from a real listing row, never from
 * client input. Deliberately does not accept a `listingId` — new
 * conversations no longer record one (see `Conversation.listingId`'s own
 * doc comment); property context lives on individual messages instead.
 */
export async function createConversation(input: {
  buyerId: string;
  ownerId: string;
}): Promise<Conversation> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversations")
    .insert({ buyer_id: input.buyerId, owner_id: input.ownerId })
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
 * newest-activity first, with inbox-list display context attached: the
 * conversation's single most recent message (its body, for the list row's
 * subtitle), and — if that message has one — the title of the listing it
 * referenced. A conversation no longer has one fixed listing (see
 * `Conversation.listingId`'s doc comment), so this is necessarily derived
 * from messages, not read directly off the conversation row.
 *
 * Three queries total, regardless of how many conversations `userId` has —
 * never one request per conversation:
 *   1. the conversations themselves;
 *   2. every message in all of them, newest-first, reduced in memory to
 *      "the first (i.e. latest) message seen per conversation_id" — the
 *      query builder has no `DISTINCT ON`/window-function support, so this
 *      is the batched equivalent; fine at this app's message volumes, but
 *      worth revisiting (e.g. an RPC using `DISTINCT ON`) if a user's
 *      total message count ever grows large enough for fetching every
 *      message to matter;
 *   3. the titles of whichever listings those latest messages reference
 *      (skipped entirely if none do).
 */
export async function getUserConversations(userId: string): Promise<ConversationWithContext[]> {
  const supabase = await createClient();
  const { data: conversationRows, error } = await supabase
    .from("conversations")
    .select()
    .or(`buyer_id.eq.${userId},owner_id.eq.${userId}`)
    .order("last_message_at", { ascending: false });
  if (error) throw error;
  if (conversationRows.length === 0) return [];

  const conversationIds = conversationRows.map((row) => row.id);
  const { data: messageRows, error: messagesError } = await supabase
    .from("messages")
    .select("conversation_id, body, listing_id")
    .in("conversation_id", conversationIds)
    .order("created_at", { ascending: false });
  if (messagesError) throw messagesError;

  const latestByConversationId = new Map<string, { body: string; listingId: string | null }>();
  for (const row of messageRows) {
    if (!latestByConversationId.has(row.conversation_id)) {
      latestByConversationId.set(row.conversation_id, { body: row.body, listingId: row.listing_id });
    }
  }

  const listingIds = Array.from(
    new Set(
      Array.from(latestByConversationId.values())
        .map((latest) => latest.listingId)
        .filter((id): id is string => id !== null),
    ),
  );
  let titleByListingId = new Map<string, string>();
  if (listingIds.length > 0) {
    const { data: listingRows, error: listingsError } = await supabase
      .from("listings")
      .select("id, title")
      .in("id", listingIds);
    if (listingsError) throw listingsError;
    titleByListingId = new Map(listingRows.map((row) => [row.id, row.title]));
  }

  return conversationRows.map((row) => {
    const latest = latestByConversationId.get(row.id) ?? null;
    return {
      ...mapConversationRow(row),
      lastMessageBody: latest?.body ?? null,
      latestListingTitle: latest?.listingId ? (titleByListingId.get(latest.listingId) ?? null) : null,
    };
  });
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
 * `listingId` is optional — a message doesn't have to be about a specific
 * property; when given, the `messages.listing_id` foreign key is the only
 * guarantee this function relies on (it must name a real listing) — RLS
 * never inspects this column's value when deciding whether the insert is
 * allowed, so it cannot be used to influence conversation authorization.
 */
export async function createMessage(input: {
  conversationId: string;
  senderId: string;
  body: string;
  listingId?: string | null;
}): Promise<Message> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: input.conversationId,
      sender_id: input.senderId,
      body: input.body,
      listing_id: input.listingId ?? null,
    })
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
