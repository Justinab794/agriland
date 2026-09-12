import { CheckCircle2, ImageOff } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** What the success screen shows about the product — built entirely from values already in the form's own state (category name looked up from the `categories` prop, price/unit from the fields just submitted, cover image from the first surviving/newly-added photo's own preview URL). Never a re-fetch, never fabricated. */
export interface ProductSuccessSummary {
  title: string;
  priceLabel: string;
  categoryName: string | null;
  imageUrl: string | null;
}

/**
 * The seller-facing confirmation shown after `createProductAction` or
 * `updateProductAction` succeeds (Part 1 / Part 8) — replaces the old
 * plain "Product listed" / two small buttons with a composed success
 * moment: icon → heading → product preview → actions, each with a short,
 * staggered entry animation (`prefers-reduced-motion` is handled globally
 * in `globals.css`, which zeroes every animation duration/iteration when
 * set — nothing extra needed here).
 *
 * Shared between create and edit so both flows end at the same visual
 * language (Part 14) — `mode` only changes copy and which secondary
 * action is offered (`onListAnother` vs. a plain link back to My
 * Products), never the layout.
 */
export function ProductSuccessScreen({
  mode,
  productId,
  message,
  isPartial,
  summary,
  onListAnother,
}: {
  mode: "create" | "edit";
  productId: string;
  message: string;
  isPartial: boolean;
  summary: ProductSuccessSummary | null;
  onListAnother?: () => void;
}) {
  const heading = isPartial
    ? mode === "create"
      ? "Product listed — check your photos"
      : "Changes saved — check your photos"
    : mode === "create"
      ? "Product Listed Successfully"
      : "Product Updated Successfully";

  const supportingCopy = isPartial
    ? message
    : mode === "create"
      ? "Your product is now live and visible to buyers across India."
      : "Your changes are saved and live on your product page.";

  return (
    <Card className="overflow-hidden">
      <CardContent className="flex flex-col items-center gap-5 py-8 text-center sm:py-10">
        <div
          className={cn(
            "flex size-14 items-center justify-center rounded-full duration-500 animate-in zoom-in-50 fade-in",
            isPartial ? "bg-accent/30 text-accent-foreground" : "bg-primary/10 text-primary",
          )}
        >
          <CheckCircle2 className="size-7" aria-hidden="true" strokeWidth={2} />
        </div>

        <div
          className="flex flex-col gap-1 duration-500 animate-in fade-in slide-in-from-bottom-1"
          style={{ animationDelay: "75ms" }}
        >
          <h2 className="text-lg font-semibold text-foreground sm:text-xl">{heading}</h2>
          <p className="max-w-sm text-sm text-muted-foreground">{supportingCopy}</p>
        </div>

        {summary && (
          <div
            className="flex w-full max-w-sm items-center gap-3 rounded-xl border border-border/70 bg-muted/40 p-3 text-left duration-500 animate-in fade-in slide-in-from-bottom-1"
            style={{ animationDelay: "150ms" }}
          >
            <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
              {summary.imageUrl ? (
                <Image src={summary.imageUrl} alt="" fill sizes="56px" className="object-cover" />
              ) : (
                <div className="flex size-full items-center justify-center text-muted-foreground/40">
                  <ImageOff className="size-5" aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              {summary.categoryName && (
                <span className="text-[11px] font-medium tracking-wide text-primary uppercase">
                  {summary.categoryName}
                </span>
              )}
              <span className="line-clamp-1 text-sm font-semibold text-foreground">
                {summary.title}
              </span>
              <span className="text-sm font-bold text-foreground">{summary.priceLabel}</span>
            </div>
          </div>
        )}

        <div
          className="mt-1 flex w-full max-w-sm flex-col gap-2 duration-500 animate-in fade-in slide-in-from-bottom-1"
          style={{ animationDelay: "225ms" }}
        >
          <Link
            href={`/products/${productId}`}
            className={cn(buttonVariants({ variant: "default", size: "lg" }), "w-full")}
          >
            View Product
          </Link>
          <div className="flex gap-2">
            {mode === "create" ? (
              <Button type="button" variant="outline" className="flex-1" onClick={onListAnother}>
                List Another Product
              </Button>
            ) : (
              <Link
                href="/my-listings?tab=products"
                className={cn(buttonVariants({ variant: "outline" }), "flex-1")}
              >
                Back to My Products
              </Link>
            )}
          </div>
        </div>

        {mode === "create" && (
          <Link
            href="/my-listings?tab=products"
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Go to My Products
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
