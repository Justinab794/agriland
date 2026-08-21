"use client";

import { Newspaper, Sprout, Tags, Tractor, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { useToast } from "@/components/feedback/toast-provider";
import { cn } from "@/lib/utils";

interface CategoryShortcut {
  icon: LucideIcon;
  label: string;
  href?: string;
}

/**
 * Homepage category shortcuts. Only "Agricultural Land" is real
 * functionality (links straight to `/listings`, and gets the primary
 * green treatment as the active category) — the other three have no
 * backing feature anywhere in the app yet, so they render as honest
 * "Coming soon" placeholders (a toast on tap) rather than dead links or
 * fabricated pages.
 *
 * One horizontal row on every breakpoint — never a 2x2 wrap. Below the
 * width where all four comfortably fit (`sm:` and up), the row scrolls
 * horizontally instead; the tiles are compact enough that only very
 * narrow phones actually need to scroll.
 */
const SHORTCUTS: CategoryShortcut[] = [
  { icon: Sprout, label: "Agricultural Land", href: "/listings" },
  { icon: Tags, label: "Agri Products & Prices" },
  { icon: Tractor, label: "Equipment & Services" },
  { icon: Newspaper, label: "Agri News & Tips" },
];

const CARD_CLASS =
  "flex w-20 shrink-0 snap-start flex-col items-center gap-1 rounded-xl border p-2 text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:w-auto sm:shrink sm:p-3";

export function CategoryShortcuts() {
  const { showToast } = useToast();

  return (
    <div
      className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-3 sm:overflow-visible sm:px-0"
      role="list"
    >
      {SHORTCUTS.map(({ icon: Icon, label, href }) =>
        href ? (
          <Link
            key={label}
            href={href}
            role="listitem"
            className={cn(CARD_CLASS, "border-primary/30 bg-primary/5")}
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground sm:size-9">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <span className="text-[11px] leading-tight font-medium text-foreground sm:text-xs">
              {label}
            </span>
          </Link>
        ) : (
          <button
            key={label}
            type="button"
            role="listitem"
            onClick={() => showToast("Coming soon.")}
            className={cn(CARD_CLASS, "border-border/80 bg-card")}
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-muted text-muted-foreground sm:size-9">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <span className="text-[11px] leading-tight font-medium text-foreground sm:text-xs">
              {label}
            </span>
          </button>
        ),
      )}
    </div>
  );
}
