"use client";

import type { RealtimePostgresInsertPayload } from "@supabase/supabase-js";
import { Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { markConversationMessagesRead, sendMessage } from "@/lib/messaging/actions";
import { formatMessageTime } from "@/lib/messaging/format";
import type { Message } from "@/lib/messaging/types";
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
 * added in Phase 3B-6). Calls the real `sendMessage` Server Action directly
 * (same pattern as `OwnerEnquiries` calling `markEnquiryReadAction`) — no
 * duplicated validation or database access here. Sending still appends the
 * action's own returned row optimistically; a Supabase Realtime
 * `postgres_changes` subscription, scoped to this conversation only,
 * delivers the other participant's messages live without a refresh.
 *
 * Also calls the real, unmodified `markConversationMessagesRead` for any
 * incoming message from the other participant while this component stays
 * mounted — the same action the page already calls once on load, just
 * re-invoked for messages that arrive afterward. No second read/unread
 * system: this only ever reuses `read_at` through the existing action.
 */
export function MessageThread({
  conversationId,
  currentUserId,
  initialMessages,
}: {
  conversationId: string;
  currentUserId: string;
  initialMessages: Message[];
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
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
    const result = await sendMessage(conversationId, trimmed);
    setSending(false);

    if (result.ok) {
      setMessages((prev) => appendMessage(prev, result.message));
      setBody("");
      requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }));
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
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div
        ref={scrollContainerRef}
        className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto rounded-xl border border-border/80 p-3 sm:p-4"
      >
        {messages.length === 0 ? (
          <p className="m-auto text-sm text-muted-foreground">No messages yet. Say hello.</p>
        ) : (
          messages.map((message) => {
            const isMine = message.senderId === currentUserId;
            return (
              <div key={message.id} className={cn("flex", isMine ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm",
                    isMine
                      ? "rounded-br-sm bg-primary text-primary-foreground"
                      : "rounded-bl-sm bg-muted text-foreground",
                  )}
                >
                  <p className="whitespace-pre-line break-words">{message.body}</p>
                  <p
                    className={cn(
                      "mt-1 text-[10px]",
                      isMine ? "text-primary-foreground/70" : "text-muted-foreground",
                    )}
                  >
                    {formatMessageTime(message.createdAt)}
                  </p>
                </div>
              </div>
            );
          })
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
  );
}
