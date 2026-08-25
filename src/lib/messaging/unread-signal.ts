"use client";

/**
 * Fixes the stale-unread-badge bug: `MessageThread` and `MobileBottomNav`'s
 * `MessagesUnreadBadge` are unrelated components — the thread lives deep in
 * `/messages/[conversationId]`, the badge lives in the root layout (Phase
 * 3B-8) — with no shared parent to prop-drill through. This is a minimal,
 * dependency-free pub-sub (same module-level `Set<listener>` primitive
 * `bookmarks-store.tsx` already uses for its own mock-listing half), not a
 * new global state library: one event, "this conversation was just read,"
 * consumed by exactly the badge.
 *
 * Root cause of the bug this exists to fix: `MessagesUnreadBadge` used to
 * assume it remounted on every navigation (true before Phase 3B-8 hoisted
 * `SiteHeader`/`MobileBottomNav` into the root layout), so it only ever
 * handled realtime *increments* — reading a conversation had no way to
 * reach it once that assumption became false. Read-marking itself
 * (`markConversationMessagesRead`) is completely unchanged; this only adds
 * a way for the client-side badge to learn a read already happened.
 */
type Listener = (conversationId: string) => void;

const listeners = new Set<Listener>();

export function signalConversationRead(conversationId: string): void {
  listeners.forEach((listener) => listener(conversationId));
}

export function subscribeToConversationRead(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
