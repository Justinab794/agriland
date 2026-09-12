import { Newspaper, Sprout, Tags, Tractor, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

interface CategoryShortcut {
  icon: LucideIcon;
  label: string;
  href: string;
}

/**
 * Homepage category shortcuts. All four are now real functionality (link
 * straight to `/listings`/`/products`/`/equipment-services`/`/news`
 * respectively, and get the primary green treatment as active categories)
 * — there is no remaining "coming soon" placeholder tile.
 *
 * "Agri News & Tips" → a real `/news` link is that section's home-page
 * entry point, added in the same minimal way "Equipment & Services" was:
 * Home → Agri News & Tips → the public news feed → "Read article" on the
 * original publisher's site. This is the only change in this file — the
 * shortcut row's layout/scroll behavior below is unchanged, and the
 * now-unused `useToast` placeholder path is removed since every tile is a
 * real link.
 *
 * One horizontal row on every breakpoint — never a 2x2 wrap. Below the
 * width where all four comfortably fit (`sm:` and up), the row scrolls
 * horizontally instead; the tiles are compact enough that only very
 * narrow phones actually need to scroll.
 */
const SHORTCUTS: CategoryShortcut[] = [
  { icon: Sprout, label: "Agricultural Land", href: "/listings" },
  { icon: Tags, label: "Agricultural Products", href: "/products" },
  { icon: Tractor, label: "Equipment & Services", href: "/equipment-services" },
  { icon: Newspaper, label: "Agri News & Tips", href: "/news" },
];

const CARD_CLASS =
  "flex w-20 shrink-0 snap-start flex-col items-center gap-1 rounded-xl border p-2 text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:w-auto sm:shrink sm:p-3";

export function CategoryShortcuts() {
  return (
    <div
      className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-3 sm:overflow-visible sm:px-0"
      role="list"
    >
      {SHORTCUTS.map(({ icon: Icon, label, href }) => (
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
      ))}
    </div>
  );
}
