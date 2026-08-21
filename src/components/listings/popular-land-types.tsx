import { Sprout, Trees, TreePine, Wheat, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { LAND_TYPE_LABEL } from "@/lib/listings/format";
import type { LandType } from "@/lib/listings/types";

const LAND_TYPE_ICON: Record<LandType, LucideIcon> = {
  agricultural: Wheat,
  farmland: Sprout,
  plantation: TreePine,
  orchard: Trees,
};

export function PopularLandTypes({ types }: { types: LandType[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {types.map((type) => {
        const Icon = LAND_TYPE_ICON[type];
        return (
          <Link
            key={type}
            href={`/listings?landType=${type}`}
            className="flex flex-col items-center gap-2 rounded-xl border border-border/80 bg-card p-5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
          >
            <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-medium text-foreground">
              {LAND_TYPE_LABEL[type]}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
