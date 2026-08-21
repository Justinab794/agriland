"use client";

import { Wheat, type LucideIcon } from "lucide-react";

import { useToast } from "@/components/feedback/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface ProductEntry {
  icon: LucideIcon;
  name: string;
  unit: string;
}

/**
 * Illustrative product names only — deliberately no rate/price/trend
 * values anywhere in this component. A future mandi/commodity API
 * integration fills those in; until then, showing even a placeholder
 * number or trend arrow would risk being read as a real current rate,
 * which the redesign brief explicitly prohibits. The section-level
 * "Coming Soon" badge plus each row's own "Rates coming soon" text make
 * that unambiguous rather than relying on one disclaimer alone.
 */
const PRODUCTS: ProductEntry[] = [
  { icon: Wheat, name: "Wheat", unit: "per quintal" },
  { icon: Wheat, name: "Rice", unit: "per quintal" },
  { icon: Wheat, name: "Cotton", unit: "per quintal" },
  { icon: Wheat, name: "Onion", unit: "per quintal" },
];

export function ProductRatesSection() {
  const { showToast } = useToast();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
          Agricultural Products &amp; Current Rates
        </h2>
        <Badge variant="secondary">Coming Soon</Badge>
      </div>
      <p className="text-xs text-muted-foreground sm:text-base">
        Live mandi rates aren&apos;t connected yet — this section is a preview
        of what&apos;s coming.
      </p>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {PRODUCTS.map(({ icon: Icon, name, unit }) => (
          <Card key={name} size="sm">
            <CardContent className="flex items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium text-foreground">{name}</span>
                <span className="text-[11px] text-muted-foreground">
                  {unit} · Rates coming soon
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => showToast("Live rates are coming in a future update.")}
              >
                View
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
