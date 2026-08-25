import Image from "next/image";

import { cn } from "@/lib/utils";

const SIZE_CLASS = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-base",
  xl: "size-20 text-xl",
} as const;

/** Same shape used by `ConversationList`'s original initials-circle — kept identical so avatars and initials never look visually different in weight/casing. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase() || "A";
}

/**
 * Circular avatar, shared across the account page, conversation list, and
 * conversation header (Profile & Navigation polish batch) — one place for
 * the "real photo, or initials fallback" rendering so all three never
 * drift out of sync. Renders identically whether it's fed a real
 * `avatarUrl` or not; callers never need their own conditional.
 */
export function UserAvatar({
  avatarUrl,
  name,
  size = "md",
  className,
}: {
  avatarUrl?: string | null;
  name?: string | null;
  size?: keyof typeof SIZE_CLASS;
  className?: string;
}) {
  if (avatarUrl) {
    return (
      <span
        className={cn(
          "relative inline-block shrink-0 overflow-hidden rounded-full bg-muted",
          SIZE_CLASS[size],
          className,
        )}
      >
        <Image src={avatarUrl} alt="" fill sizes="96px" className="object-cover" />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary",
        SIZE_CLASS[size],
        className,
      )}
    >
      {initials(name?.trim() ? name : "AgriLand member")}
    </span>
  );
}
