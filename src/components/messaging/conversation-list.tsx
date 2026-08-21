import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import { formatRelativeTime } from "@/lib/messaging/format";
import type { ConversationWithListingTitle } from "@/lib/messaging/types";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase() || "A";
}

export interface ConversationListItem {
  conversation: ConversationWithListingTitle;
  otherDisplayName: string | null;
}

/** Presentational conversation list (Phase 3B-3) — no data access of its own; every field is resolved server-side by the /messages page. */
export function ConversationList({ items }: { items: ConversationListItem[] }) {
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
        {items.map(({ conversation, otherDisplayName }) => {
          const name = otherDisplayName ?? "AgriLand member";
          return (
            <Link
              key={conversation.id}
              href={`/messages/${conversation.id}`}
              className="flex items-center gap-3 rounded-lg border border-border/80 px-3 py-2.5 transition-colors hover:bg-muted"
            >
              <div
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
              >
                {initials(name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium text-foreground">{name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatRelativeTime(conversation.lastMessageAt)}
                  </span>
                </div>
                <p className="truncate text-xs text-muted-foreground">{conversation.listingTitle}</p>
              </div>
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
