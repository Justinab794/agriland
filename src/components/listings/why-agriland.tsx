import { Handshake, MapPinned, Sprout, Users2 } from "lucide-react";

const VALUES = [
  {
    icon: Handshake,
    title: "Direct owner connections",
    description: "Contact landowners directly — no agents, no middlemen.",
  },
  {
    icon: Sprout,
    title: "Agricultural land focused",
    description:
      "Built specifically for farmland, plantations, and orchards — not general real estate.",
  },
  {
    icon: MapPinned,
    title: "Search by location and size",
    description:
      "Filter by state, district, land size, and budget to find land that fits.",
  },
  {
    icon: Users2,
    title: "No unnecessary middlemen",
    description:
      "Owners list directly; buyers and renters browse and reach out on their own terms.",
  },
];

function ValueCard({ icon: Icon, title, description }: (typeof VALUES)[number]) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border/80 bg-card p-3 shadow-sm sm:gap-2.5 sm:p-4">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary sm:size-9">
        <Icon className="size-4 sm:size-4.5" aria-hidden="true" />
      </span>
      <h3 className="text-sm font-semibold text-foreground sm:font-medium">{title}</h3>
      <p className="line-clamp-3 text-xs text-muted-foreground sm:line-clamp-none sm:text-sm">
        {description}
      </p>
    </div>
  );
}

/**
 * Homepage "Why AgriLand" section — a plain, always-in-place responsive
 * grid: 2 columns on mobile, 2 on `sm`, 4 from `lg` up. No horizontal
 * scroll/rail (an earlier revision tried a swipeable card rail; that made
 * the first card sit flush against the viewport edge and clipped the
 * second on real devices, so it's been removed entirely in favor of this
 * simpler grid, which inherits the page's normal `Container` padding like
 * every other section instead of any edge-to-edge bleed). All four cards
 * are visible at once with no scrolling of any kind within the section —
 * only the description clamps to 3 lines on narrow columns so a longer
 * value prop can't blow out a card's height. Content/copy is untouched.
 */
export function WhyAgriLand() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {VALUES.map((value) => (
        <ValueCard key={value.title} {...value} />
      ))}
    </div>
  );
}
