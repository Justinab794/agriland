import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

/** One compact stat tile for the admin Overview tab — the number is the dominant element, everything else is secondary. */
export function AdminMetricCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  sub?: string;
}) {
  return (
    <Card size="sm" className="shadow-sm">
      <CardContent className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Icon className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium">{label}</span>
        </div>
        <p className="text-2xl leading-none font-semibold tabular-nums text-foreground">{value}</p>
        {sub && <p className="truncate text-[11px] text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  );
}
