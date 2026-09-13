import { Wheat, type LucideProps } from "lucide-react";
import type { ComponentType } from "react";

/** Covers both Lucide's own `forwardRef`-based icons and the plain function components hand-authored below. */
type CropIconComponent = ComponentType<LucideProps>;

/**
 * Six crop illustrations for the Agricultural Market Rates feature —
 * replacing the single generic `Wheat` icon every commodity card used to
 * share. Wheat keeps using Lucide's own `Wheat` icon (it already genuinely
 * depicts a wheat ear — no need to redraw it); Rice, Maize, Cotton, Onion,
 * and Potato are hand-authored here, since Lucide has no accurate icon for
 * any of them (its `Carrot`/`Bean`/`Leaf` icons don't represent these
 * crops and were deliberately not substituted in). Every path below is
 * original, simple, geometric line art — no downloaded or copyrighted
 * imagery — drawn in the same 24×24, `currentColor` stroke style as
 * Lucide's own icons so they sit naturally in the same badge/size
 * treatment (`size-*` classes, `text-*` for color) used everywhere else in
 * this codebase.
 */

function RiceIcon(props: LucideProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 21c0-6 2-9 2-13" />
      <ellipse cx="14.6" cy="6.5" rx="1.6" ry="1" transform="rotate(35 14.6 6.5)" />
      <ellipse cx="13.6" cy="9.3" rx="1.6" ry="1" transform="rotate(35 13.6 9.3)" />
      <ellipse cx="13" cy="12.2" rx="1.6" ry="1" transform="rotate(35 13 12.2)" />
      <ellipse cx="12.6" cy="15.1" rx="1.6" ry="1" transform="rotate(35 12.6 15.1)" />
    </svg>
  );
}

function MaizeIcon(props: LucideProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 2c3 2.5 4 6 4 10s-1 8-4 10c-3-2-4-6-4-10s1-7.5 4-10Z" />
      <path d="M9 7h6M8.5 10.5h7M8.5 14h7M9 17.5h6" />
      <path d="M8 5c-1.5 1-2.5 2.5-2.5 2.5M16 5c1.5 1 2.5 2.5 2.5 2.5" />
    </svg>
  );
}

function CottonIcon(props: LucideProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 12v9" />
      <path d="M12 12c-1-2-1-4 0-5" />
      <circle cx="9" cy="8.5" r="2.6" />
      <circle cx="15" cy="8.5" r="2.6" />
      <circle cx="12" cy="6" r="2.8" />
    </svg>
  );
}

function OnionIcon(props: LucideProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 3c1.2 1.3 1.8 2.2 2 3" />
      <path d="M12 3c-1.2 1.3-1.8 2.2-2 3" />
      <path d="M12 6c4 1 6 4.5 6 8s-2.7 7-6 7-6-3.5-6-7 2-7 6-8Z" />
      <path d="M9.5 9c1 3 1 7.5 0 11M14.5 9c-1 3-1 7.5 0 11" />
    </svg>
  );
}

function PotatoIcon(props: LucideProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M17.5 8c1.8 1 2.8 2.8 2.4 5-.4 2.5-1.4 4.4-3.9 5.8-2.8 1.6-6.5 1.7-9-.3-2-1.6-2.8-4-2.3-6.5.4-2 1.7-3.6 3.6-4.6-.3-1.4.1-2.8 1.3-3.7 1.4-1 3.3-1 4.7 0 1-.7 2.2-.6 3.2.3Z" />
      <circle cx="10" cy="11" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="13" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="11.5" cy="15.5" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export type CropIconId = "wheat" | "rice" | "maize" | "cotton" | "onion" | "potato";

interface CropVisual {
  Icon: CropIconComponent;
  badgeClassName: string;
  /**
   * Real photographic swatch (`public/images/commodities/*.jpg`) — close-up,
   * top-down commodity photos generated to match the reference market-rate
   * design's circular photo-swatch treatment (see `MarketPriceTickerRow`,
   * which renders this in a `rounded-full` frame instead of the plain icon
   * badge whenever it's present). `maize`/`cotton` don't have one yet (the
   * image-generation service hit its daily limit mid-batch) — those two
   * still render their existing hand-authored SVG icon badge as a fallback
   * until the remaining two photos can be generated.
   */
  photoSrc?: string;
}

/** Icon + a subtle, crop-specific accent color pair (badge background / icon color) — never used to imply price direction, only crop identity. `photoSrc`, where present, takes visual precedence (see `MarketPriceTickerRow`). */
export const CROP_VISUALS: Record<CropIconId, CropVisual> = {
  wheat: {
    Icon: Wheat,
    badgeClassName: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    photoSrc: "/images/commodities/wheat.jpg",
  },
  rice: {
    Icon: RiceIcon,
    badgeClassName: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    photoSrc: "/images/commodities/rice.jpg",
  },
  maize: { Icon: MaizeIcon, badgeClassName: "bg-orange-500/10 text-orange-600 dark:text-orange-400" },
  cotton: { Icon: CottonIcon, badgeClassName: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  onion: {
    Icon: OnionIcon,
    badgeClassName: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    photoSrc: "/images/commodities/onion.jpg",
  },
  potato: {
    Icon: PotatoIcon,
    badgeClassName: "bg-yellow-800/10 text-yellow-800 dark:text-yellow-600",
    photoSrc: "/images/commodities/potato.jpg",
  },
};

const DEFAULT_VISUAL: CropVisual = { Icon: Wheat, badgeClassName: "bg-primary/10 text-primary" };

/** Falls back to a neutral Wheat badge for any commodity outside the six illustrated ones — every commodity in the wider catalogue still gets a consistent badge, just without a bespoke icon yet. */
export function getCropVisual(commodityId: string): CropVisual {
  return (CROP_VISUALS as Record<string, CropVisual>)[commodityId] ?? DEFAULT_VISUAL;
}
