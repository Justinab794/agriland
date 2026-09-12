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
    <div className="flex flex-col gap-2.5 rounded-xl border border-border/80 bg-card p-4 shadow-sm">
      <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4.5" aria-hidden="true" />
      </span>
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

/**
 * Homepage "Why AgriLand" section. Below `sm`, this is a horizontally
 * swipeable card rail rather than four large stacked cards — the previous
 * layout made the homepage very tall on mobile for four short value
 * propositions. Same `-mx-4 px-4` edge-to-edge bleed + hidden-scrollbar
 * technique already used by `ProductCategoryFilter`'s chip row, and the
 * same "peek the next card" affordance via `snap-start` cards narrower than
 * the viewport rather than a full-bleed single card. At `sm` and up this
 * reverts to a plain, non-scrolling grid (unchanged from before). The two
 * layouts render the same four cards via the same `ValueCard`, just
 * arranged differently — content/copy is untouched.
 */
export function WhyAgriLand() {
  return (
    <>
      <div
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:hidden [&::-webkit-scrollbar]:hidden"
        role="list"
        aria-label="Why AgriLand"
      >
        {VALUES.map((value) => (
          <div key={value.title} role="listitem" className="w-[232px] shrink-0 snap-start">
            <ValueCard {...value} />
          </div>
        ))}
      </div>

      <div className="hidden gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-4">
        {VALUES.map((value) => (
          <ValueCard key={value.title} {...value} />
        ))}
      </div>
    </>
  );
}
