import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Shared page-width wrapper. Use for any section that should align to the
 * site's content width instead of hand-rolling `max-w-*` + padding.
 */
export function Container({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8", className)}>
      {children}
    </div>
  );
}
