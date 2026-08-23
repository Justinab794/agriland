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

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Date-only label for a message thread's date separators: "Today",
 * "Yesterday", "22 Aug" (earlier this year), or "22 Aug 2025" (a previous
 * year). Always computed from the browser's local timezone — `new Date(iso)`
 * and its local getters (`getFullYear`/`getMonth`/`getDate`) already resolve
 * against whatever timezone the runtime is configured with, so this never
 * touches or reinterprets the stored UTC timestamp itself, only how it's
 * displayed.
 */
export function formatMessageDateLabel(iso: string): string {
  const date = new Date(iso);
  const now = new Date();

  const dayDiff = Math.round(
    (startOfLocalDay(now).getTime() - startOfLocalDay(date).getTime()) / 86_400_000,
  );

  if (dayDiff === 0) return "Today";
  if (dayDiff === 1) return "Yesterday";

  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: sameYear ? undefined : "numeric",
  });
}
