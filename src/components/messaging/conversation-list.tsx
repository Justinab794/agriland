"use client";

import type { RealtimeChannel, RealtimePostgresInsertPayload } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useState } from "react";

import { UserAvatar } from "@/components/profiles/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatRelativeTime } from "@/lib/messaging/format";
import type { ConversationWithContext } from "@/lib/messaging/types";
import type { Database } from "@/lib/supabase/database.types";
import { getRealtimeReadyClient } from "@/lib/supabase/realtime-client";
import { cn } from "@/lib/utils";

type MessageRow = Database["public"]["Tables"]["messages"]["Row"];

// Duplicated (not imported) from mobile-bottom-nav.tsx's identical helper —
// that file is intentionally left untouched this phase, and a one-line
// formatter is cheaper to repeat than to share across the boundary.
function formatUnreadBadge(count: number): string {
  return count > 9 ? "9+" : String(count);
}

export interface ConversationListItem {
  conversation: ConversationWithContext;
  otherDisplayName: string | null;
  otherAvatarUrl: string | null;
  unreadCount: number;
}

/**
 * Conversation list (Phase 3B-3, unread indicators + Realtime added in
 * Phase 3B-5). Became a Client Component for this phase specifically to
 * hold live unread state — every field is still resolved server-side by
 * the /messages page; this component owns no data access of its own beyond
 * the Realtime subscription below.
 *
 * "Unify conversations by participant pair" batch: the person is the row's
 * primary identity (the whole point of that batch — a conversation is no
 * longer tied to one listing), so the subtitle is now the conversation's
 * most recent message body, WhatsApp-style, with the listing that message
 * referenced (if any) shown as a small secondary line above it — never
 * implying the conversation belongs exclusively to that property.
 *
 * Realtime uses the same `getRealtimeReadyClient()` helper (and the same
 * session-then-setAuth sequencing already proven in message-thread.tsx) as
 * the mobile nav badge — a second *instance* of the same pattern, not a
 * second Realtime architecture. Scoped to `sender_id=neq.<currentUserId>`;
 * actual delivery is still gated by the unchanged `messages` SELECT RLS
 * policy, exactly as everywhere else.
 */
export function ConversationList({
  items,
  currentUserId,
}: {
  items: ConversationListItem[];
  currentUserId: string;
}) {
  // Seeded once from server-rendered props. This component's normal
  // lifecycle is a fresh mount on every navigation to /messages (a new
  // page.tsx render with fresh data), so the initializer below is what
  // establishes correctness on every real visit — Realtime only needs to
  // handle increments while already mounted, not reconcile against props.
  const [unreadByConversationId, setUnreadByConversationId] = useState<Record<string, number>>(
    () => Object.fromEntries(items.map((item) => [item.conversation.id, item.unreadCount])),
  );

  useEffect(() => {
    let cancelled = false;
    let client: Awaited<ReturnType<typeof getRealtimeReadyClient>> | null = null;
    let channel: RealtimeChannel | null = null;

    async function subscribe() {
      const supabase = await getRealtimeReadyClient();
      if (cancelled) return;
      client = supabase;

      channel = supabase
        .channel(`messages-list:${currentUserId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `sender_id=neq.${currentUserId}`,
          },
          (payload: RealtimePostgresInsertPayload<MessageRow>) => {
            if (payload.new.sender_id === currentUserId) return;
            const conversationId = payload.new.conversation_id;
            setUnreadByConversationId((prev) => ({
              ...prev,
              [conversationId]: (prev[conversationId] ?? 0) + 1,
            }));
          },
        )
        .subscribe((status, err) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.error(`[ConversationList] realtime ${status}`, err);
          }
        });
    }

    void subscribe();

    return () => {
      cancelled = true;
      if (client && channel) {
        void client.removeChannel(channel);
      }
    };
  }, [currentUserId]);

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
          <p className="text-sm text-muted-foreground">
            No conversations yet. Message a listing owner from a property page to start one.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-2">
        {items.map(({ conversation, otherDisplayName, otherAvatarUrl }) => {
          const name = otherDisplayName ?? "AgriLand member";
          const unreadCount = unreadByConversationId[conversation.id] ?? 0;
          const isUnread = unreadCount > 0;
          return (
            <Link
              key={conversation.id}
              href={`/messages/${conversation.id}`}
              className={cn(
                "flex items-center gap-3 rounded-lg border border-border/80 px-3 py-2.5 transition-colors hover:bg-muted",
                isUnread && "border-primary/20 bg-primary/5",
              )}
            >
              <UserAvatar avatarUrl={otherAvatarUrl} name={name} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "truncate text-sm text-foreground",
                      isUnread ? "font-semibold" : "font-medium",
                    )}
                  >
                    {name}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(conversation.lastMessageAt)}
                    </span>
                    {isUnread && (
                      <Badge className="h-5 min-w-5 justify-center rounded-full px-1.5 text-[10px]">
                        {formatUnreadBadge(unreadCount)}
                      </Badge>
                    )}
                  </span>
                </div>
                {conversation.latestListingTitle && (
                  <p className="truncate text-[11px] font-medium text-primary/80">
                    {conversation.latestListingTitle}
                  </p>
                )}
                <p
                  className={cn(
                    "truncate text-xs",
                    isUnread ? "font-medium text-foreground" : "text-muted-foreground",
                  )}
                >
                  {conversation.lastMessageBody ?? "No messages yet"}
                </p>
              </div>
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
