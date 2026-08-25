"use client";

import type {
  RealtimePostgresDeletePayload,
  RealtimePostgresInsertPayload,
} from "@supabase/supabase-js";
import { Send, Trash2 } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { deleteMessage, markConversationMessagesRead, sendMessage } from "@/lib/messaging/actions";
import { formatMessageDateLabel, formatMessageTime } from "@/lib/messaging/format";
import type { Message } from "@/lib/messaging/types";
import { signalConversationRead } from "@/lib/messaging/unread-signal";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

const MAX_BODY_LENGTH = 4000;

// How close to the bottom (px) still counts as "already at the bottom" —
// matches the common chat-app threshold: close enough that following a new
// message is clearly what the user wants, without requiring them to be
// pixel-perfect at the very end.
const NEAR_BOTTOM_THRESHOLD_PX = 150;

type MessageRow = Database["public"]["Tables"]["messages"]["Row"];

// Duplicated from the (server-only) src/lib/messaging/queries.ts rather than
// shared: that module transitively imports next/headers via the server
// Supabase client, which cannot be imported into a Client Component's module
// graph at all. Same reasoning as storage-client.ts's safeExtension() — a
// few lines is cheaper than restructuring the server/client boundary for one
// pure mapper.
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
 * Inserts `incoming` if it isn't already present (by id) and keeps the list
 * sorted by `createdAt`. Shared by the optimistic post-send append and the
 * realtime INSERT handler below, so a message arriving through either path
 * — including the realtime echo of a message this same client just sent —
 * is deduplicated identically and can never be added twice.
 */
function appendMessage(prev: Message[], incoming: Message): Message[] {
  if (prev.some((message) => message.id === incoming.id)) return prev;
  return [...prev, incoming].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/**
 * Message bubbles + composer for one conversation (Phase 3B-3, realtime
 * added in Phase 3B-4, WhatsApp-style scroll + mark-read-while-viewing
 * added in Phase 3B-6, date separators + delete added in Phase 3B-7). Calls
 * the real `sendMessage` Server Action directly (same pattern as
 * `OwnerEnquiries` calling `markEnquiryReadAction`) — no duplicated
 * validation or database access here. Sending still appends the action's
 * own returned row optimistically; a Supabase Realtime `postgres_changes`
 * subscription, scoped to this conversation only, delivers the other
 * participant's messages live without a refresh.
 *
 * Also calls the real, unmodified `markConversationMessagesRead` for any
 * incoming message from the other participant while this component stays
 * mounted — the same action the page already calls once on load, just
 * re-invoked for messages that arrive afterward. No second read/unread
 * system: this only ever reuses `read_at` through the existing action.
 *
 * Deletion: only a message's own sender ever sees a delete control (see the
 * `isMine` branch in the render below); `deleteMessage` itself carries no
 * sender parameter at all, so there is nothing here to spoof — RLS
 * (`sender_id = auth.uid()`) is what actually enforces it either way. The
 * same realtime channel used for INSERT also listens for DELETE, so a
 * removal — by either participant's own action — disappears for both sides
 * live, without a second Realtime subscription.
 */
export function MessageThread({
  conversationId,
  currentUserId,
  initialMessages,
  activeListingId = null,
}: {
  conversationId: string;
  currentUserId: string;
  initialMessages: Message[];
  /**
   * "Unify conversations by participant pair" batch: the listing (if any)
   * this specific visit to the conversation started from — see the
   * `listingId` query param read by the page and set by
   * `MessageOwnerButton`. Attached to every message sent while this
   * component instance stays mounted; never inferred or auto-attached
   * from the conversation's own history.
   */
  activeListingId?: string | null;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { showToast } = useToast();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  function isNearBottom(): boolean {
    const el = scrollContainerRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_THRESHOLD_PX;
  }

  // Opening a conversation shows the latest messages immediately — no
  // animation, this is the initial position, not a follow-up scroll.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "auto" });
  }, [conversationId]);

  // The page that renders this component already marks the conversation
  // read server-side on every load (see ConversationPage's
  // `markConversationMessagesRead` call) — this signals that same fact to
  // `MessagesUnreadBadge` (mounted separately, in the root layout), which
  // has no other way to learn it happened. Not a second read/unread
  // mechanism: `read_at` is still the only source of truth, this just tells
  // an already-correct badge to stop counting a conversation that's open.
  useEffect(() => {
    signalConversationRead(conversationId);
  }, [conversationId]);

  // Realtime: live-deliver the other participant's messages while this
  // conversation is open. Scoped to exactly this conversation_id via the
  // server-side filter — this client never receives rows from any other
  // conversation, and RLS (unchanged) independently governs which rows this
  // user's subscription is even allowed to see in the first place.
  // Re-subscribes whenever `conversationId` changes and unsubscribes on
  // unmount, so navigating between conversations never leaks a channel.
  //
  // Diagnosed root cause of "realtime never delivers in production": with
  // @supabase/ssr's createBrowserClient, the session is recovered from
  // cookies asynchronously, and the Realtime socket only learns the signed-in
  // user's JWT via an `onAuthStateChange` listener — there is no synchronous
  // "token ready" path for this client configuration. Calling
  // `.channel(...).subscribe()` immediately after `createClient()` (as this
  // used to) could join the channel before that JWT was attached, so the
  // join went through unauthenticated — RLS then correctly (and silently)
  // filtered out every event, since `auth.uid()` was NULL for that
  // connection. Explicitly resolving the session and pushing its token onto
  // `supabase.realtime` via `setAuth()` *before* subscribing removes that
  // race deterministically, rather than hoping an internal listener already
  // fired in time.
  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;

    async function subscribeToConversation() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (cancelled) return;

      if (session?.access_token) {
        await supabase.realtime.setAuth(session.access_token);
        if (cancelled) return;
      } else {
        // Shouldn't happen — this page is already auth-gated server-side —
        // but worth surfacing rather than silently subscribing unauthenticated.
        console.warn(
          `[MessageThread] no session available before subscribing to conversation ${conversationId}; realtime events may not be delivered until reconnect.`,
        );
      }

      channel = supabase
        .channel(`messages:conversation:${conversationId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload: RealtimePostgresInsertPayload<MessageRow>) => {
            const incoming = mapMessageRow(payload.new);
            // Read the scroll position before appending — checking after
            // would always see "not near bottom" once the list has grown.
            const shouldFollow = isNearBottom();
            setMessages((prev) => appendMessage(prev, incoming));
            if (shouldFollow) {
              requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }));
            }

            // The user is actively looking at this conversation right now —
            // an incoming message from the other participant is read the
            // moment it arrives, same as opening the conversation fresh.
            // Reuses the existing action/read_at column; not awaited, since
            // it doesn't affect what's rendered.
            if (incoming.senderId !== currentUserId) {
              markConversationMessagesRead(conversationId).catch((error: unknown) => {
                console.error("MessageThread: failed to mark incoming message read", error);
              });
            }
          },
        )
        .on(
          "postgres_changes",
          {
            event: "DELETE",
            schema: "public",
            table: "messages",
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload: RealtimePostgresDeletePayload<MessageRow>) => {
            // `payload.old` only carries the primary key under this table's
            // default REPLICA IDENTITY (no schema change needed for that) —
            // enough to remove the row locally regardless of which
            // participant deleted it, or whether this same client already
            // removed it optimistically after its own delete succeeded.
            const deletedId = payload.old.id;
            if (!deletedId) return;
            setMessages((prev) => prev.filter((message) => message.id !== deletedId));
          },
        )
        .subscribe((status, err) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.error(
              `[MessageThread] realtime ${status} for conversation ${conversationId}`,
              err,
            );
          }
        });
    }

    void subscribeToConversation();

    return () => {
      cancelled = true;
      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [conversationId, currentUserId]);

  async function submitMessage() {
    const trimmed = body.trim();
    if (!trimmed || sending) return;

    setSending(true);
    const result = await sendMessage(conversationId, trimmed, activeListingId);
    setSending(false);

    if (result.ok) {
      setMessages((prev) => appendMessage(prev, result.message));
      setBody("");
      requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }));
    } else {
      showToast(result.message);
    }
  }

  async function confirmDelete() {
    const id = messageToDelete;
    if (!id) return;

    setDeleting(true);
    const result = await deleteMessage(id);
    setDeleting(false);
    setMessageToDelete(null);

    if (result.ok) {
      setMessages((prev) => prev.filter((message) => message.id !== id));
    } else {
      showToast(result.message);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submitMessage();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitMessage();
    }
  }

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div
          ref={scrollContainerRef}
          className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto rounded-xl border border-border/80 p-3 sm:p-4"
        >
          {messages.length === 0 ? (
            <p className="m-auto text-sm text-muted-foreground">No messages yet. Say hello.</p>
          ) : (
            (() => {
              // Plain loop-local variable, not state — recomputed fresh
              // every render from the already-sorted `messages` array, so
              // any message (initial, optimistically sent, or
              // realtime-delivered) gets grouped identically with no
              // separate formatting path.
              let lastDateKey: string | null = null;
              return messages.map((message) => {
                const isMine = message.senderId === currentUserId;
                const dateKey = new Date(message.createdAt).toDateString();
                const showDateSeparator = dateKey !== lastDateKey;
                lastDateKey = dateKey;

                return (
                  <Fragment key={message.id}>
                    {showDateSeparator && (
                      <div className="my-1 flex items-center gap-3" aria-hidden="true">
                        <div className="h-px flex-1 bg-border" />
                        <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                          {formatMessageDateLabel(message.createdAt)}
                        </span>
                        <div className="h-px flex-1 bg-border" />
                      </div>
                    )}
                    <div className={cn("flex", isMine ? "justify-end" : "justify-start")}>
                      <div
                        className={cn(
                          "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm",
                          isMine
                            ? "rounded-br-sm bg-primary text-primary-foreground"
                            : "rounded-bl-sm bg-muted text-foreground",
                        )}
                      >
                        <p className="whitespace-pre-line break-words">{message.body}</p>
                        {isMine ? (
                          <p className="mt-1 flex items-center justify-end gap-1 text-[10px] text-primary-foreground/70">
                            {formatMessageTime(message.createdAt)}
                            <button
                              type="button"
                              onClick={() => setMessageToDelete(message.id)}
                              aria-label="Delete message"
                              className="rounded p-0.5 outline-none transition-colors hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                            >
                              <Trash2 className="size-3" aria-hidden="true" />
                            </button>
                          </p>
                        ) : (
                          <p className="mt-1 text-[10px] text-muted-foreground">
                            {formatMessageTime(message.createdAt)}
                          </p>
                        )}
                      </div>
                    </div>
                  </Fragment>
                );
              });
            })()
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSubmit} className="flex shrink-0 items-end gap-2">
          <Textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message…"
            rows={1}
            maxLength={MAX_BODY_LENGTH}
            className="min-h-10"
          />
          <Button
            type="submit"
            size="icon"
            disabled={sending || body.trim().length === 0}
            aria-label="Send message"
          >
            <Send className="size-4" aria-hidden="true" />
          </Button>
        </form>
      </div>

      <Dialog
        open={messageToDelete !== null}
        onOpenChange={(open) => !open && setMessageToDelete(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete message?</DialogTitle>
            <DialogDescription>This can&apos;t be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setMessageToDelete(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void confirmDelete()}
              disabled={deleting}
            >
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
