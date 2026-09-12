import Link from "next/link";
import type { ReactNode } from "react";

/**
 * One shared card shell for the admin Land/Product/Equipment managers
 * (Pre-Launch Admin Foundation UI redesign) — thumbnail + title + status up
 * top, a few compact metadata lines, and a moderation-action row along the
 * bottom, separated by a hairline. The same shell renders identically on
 * mobile and desktop (no separate layouts to maintain) — width alone
 * changes how much of the metadata is visible at a glance, per the
 * decision to let one responsive component do this rather than branching
 * into two implementations.
 *
 * Deliberately dumb: it only lays out pre-built pieces (thumbnail node,
 * status badge node, meta lines, actions node) — every type-specific field
 * (owner vs. vendor, location vs. category, price formatting) stays in the
 * calling manager, so this component never needs to know about
 * listings/products/equipment_services at all.
 */
export function AdminRecordCard({
  thumbnail,
  title,
  titleHref,
  status,
  metaLines,
  actions,
}: {
  thumbnail: ReactNode;
  title: string;
  titleHref: string;
  status: ReactNode;
  metaLines: ReactNode[];
  actions: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-border/70 bg-card p-2.5 shadow-sm ring-1 ring-foreground/5 transition-shadow sm:p-3 sm:hover:shadow-md">
      <div className="flex gap-3">
        {thumbnail}

        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={titleHref}
              target="_blank"
              className="line-clamp-1 text-sm font-semibold text-foreground hover:text-primary hover:underline"
            >
              {title}
            </Link>
            <span className="shrink-0">{status}</span>
          </div>
          {metaLines.map((line, index) => (
            <p key={index} className="line-clamp-1 text-xs text-muted-foreground">
              {line}
            </p>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-1 border-t border-border/60 pt-2">{actions}</div>
    </div>
  );
}
