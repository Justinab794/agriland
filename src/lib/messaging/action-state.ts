import type { Conversation, Message } from "@/lib/messaging/types";

/**
 * Result shapes for the messaging Server Actions (see
 * `src/lib/messaging/actions.ts`). Kept out of that file for the same
 * reason as every other `action-state.ts`/result-type module in this
 * project: a `"use server"` file may only export async functions, not
 * plain objects/types.
 *
 * Modeled as plain `{ ok, ... }` discriminated results (matching
 * `ArchiveListingActionResult` / `MarkEnquiryStatusResult`), not the
 * `useActionState`-style `{status: "idle"|"error"|"success"}` shape used
 * by `createEnquiryAction`/`createListingReportAction` — those are bound
 * to a single `<form action>` submission. A chat "send message" or
 * "get/create this conversation" call is a repeated, low-latency,
 * plain-async-call interaction (closer to how `toggleBookmark` or
 * `markEnquiryReadAction` are actually invoked from a Client Component),
 * which is the more realistic fit for a future messaging UI.
 */

export type GetOrCreateConversationResult =
  | { ok: true; conversation: Conversation }
  | { ok: false; message: string };

export type SendMessageResult =
  | { ok: true; message: Message }
  | { ok: false; message: string };

export type MarkConversationReadResult = { ok: true } | { ok: false; message: string };

export type DeleteMessageResult = { ok: true } | { ok: false; message: string };
