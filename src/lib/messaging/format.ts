/**
 * Display formatting for messaging UI (Phase 3B-3) — mirrors the role of
 * `src/lib/listings/format.ts` for its own domain. Pure formatting only, no
 * data access.
 */

/** Informal "time ago" style for a conversation's last-activity timestamp, falling back to a plain date once it's more than a week old. */
export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/** A single message's timestamp inside a thread — always a clock time, since message order already conveys sequence. */
export function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}
