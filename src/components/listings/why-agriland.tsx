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

export function WhyAgriLand() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {VALUES.map(({ icon: Icon, title, description }) => (
        <div
          key={title}
          className="flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-5"
        >
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <h3 className="font-medium text-foreground">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      ))}
    </div>
  );
}
