import { Leaf, Newspaper, Sprout, Tractor, type LucideIcon } from "lucide-react";
import Link from "next/link";

interface CategoryShortcut {
  icon: LucideIcon;
  label: string;
  caption: string;
  href: string;
}

/**
 * Homepage category shortcuts — rebuilt to match reference-image-2's own
 * four cards exactly: same order (Land, Equipment, Products, News — not
 * the previous Land/Products/Equipment/News ordering), same full two-line
 * labels + small caption under each (previously trimmed to single short
 * labels for density; the reference keeps the caption), same dark-green
 * circular icon badge with a white icon (previously a pale badge), same
 * translucent sage card tint over the photo (previously near-opaque
 * white). `grid-cols-4` at every breakpoint — no scroll, no 2x2 wrap, all
 * four always visible on a 360-430px viewport. Routes are unchanged —
 * still real links to `/listings`, `/equipment-services`, `/products`,
 * `/news`.
 *
 * Corrective pass (comparing `Current-card-background.jpeg` against
 * `reference-card-background.png` directly): the grass behind the cards
 * was sharply in-focus and visible right through them, unlike the
 * reference's softer, blurred backdrop. `backdrop-blur-[1px]` (barely
 * perceptible) bumped to `backdrop-blur-md`, and the card's own tint
 * opacity raised from `/70` to `/80` for the reference's more defined,
 * less see-through card surface.
 */
const SHORTCUTS: CategoryShortcut[] = [
  { icon: Sprout, label: "Agricultural Land", caption: "Buy · Rent · Lease", href: "/listings" },
  { icon: Tractor, label: "Equipment & Services", caption: "Tools for growth", href: "/equipment-services" },
  { icon: Leaf, label: "Agricultural Products", caption: "Farm to market", href: "/products" },
  { icon: Newspaper, label: "Agri News & Tips", caption: "Learn & Grow", href: "/news" },
];

export function CategoryShortcuts() {
  return (
    <div className="grid grid-cols-4 gap-1.5 sm:gap-3" role="list">
      {SHORTCUTS.map(({ icon: Icon, label, caption, href }) => (
        <Link
          key={label}
          href={href}
          role="listitem"
          className="flex flex-col items-start gap-1.5 rounded-xl bg-[oklch(0.88_0.035_120)]/80 p-2 shadow-sm backdrop-blur-md transition-colors duration-200 hover:bg-[oklch(0.88_0.035_120)]/90 sm:gap-2 sm:rounded-2xl sm:p-4"
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[oklch(0.28_0.06_150)] text-white sm:size-10">
            <Icon className="size-3.5 sm:size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-[10.5px] leading-tight font-bold text-foreground sm:text-sm">
              {label}
            </span>
            <span className="text-[8px] leading-tight text-muted-foreground sm:text-xs">
              {caption}
            </span>
          </span>
        </Link>
      ))}
    </div>
  );
}
