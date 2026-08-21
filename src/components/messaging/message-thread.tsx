"use client";

import { Send } from "lucide-react";
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { sendMessage } from "@/lib/messaging/actions";
import { formatMessageTime } from "@/lib/messaging/format";
import type { Message } from "@/lib/messaging/types";
import { cn } from "@/lib/utils";

const MAX_BODY_LENGTH = 4000;

/**
 * Message bubbles + composer for one conversation (Phase 3B-3). Calls the
 * real `sendMessage` Server Action directly (same pattern as
 * `OwnerEnquiries` calling `markEnquiryReadAction`) — no duplicated
 * validation or database access here. New messages are appended optimistically
 * from the action's own returned row; no realtime/polling in this phase, so a
 * reply from the other participant only appears on next page load.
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
  const bottomRef = useRef<HTMLDivElement>(null);

  async function submitMessage() {
    const trimmed = body.trim();
    if (!trimmed || sending) return;

    setSending(true);
    const result = await sendMessage(conversationId, trimmed);
    setSending(false);

    if (result.ok) {
      setMessages((prev) => [...prev, result.message]);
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
    <div className="flex flex-1 flex-col gap-3">
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto rounded-xl border border-border/80 p-3 sm:p-4">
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

      <form onSubmit={handleSubmit} className="flex items-end gap-2">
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
