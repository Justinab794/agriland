"use client";

import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type TouchEvent } from "react";

import { cn } from "@/lib/utils";

/**
 * Product-detail image gallery (Agri Products & Prices). Deliberately its
 * own component rather than a change to `src/components/listings/image-
 * gallery.tsx` — that component is shared with the approved land-listing
 * detail page (`/listings/view/[id]`), and this batch must not touch land
 * marketplace behavior. Same data contract as the listings gallery
 * (`images[0]` is the cover/primary photo, in upload order) plus touch-swipe
 * on the main image and a slightly more compact thumbnail treatment tuned
 * for this page's density.
 *
 * The real bug this replaces wasn't in this rendering layer at all — see
 * `createProductAction` in `src/lib/products/actions.ts` for the actual
 * root-cause fix (a partial image-upload failure could leave the
 * database's `sort_order` starting above 0). This component simply renders
 * whatever `images` it's given, in order, without ever inventing or
 * dropping entries.
 */
export function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const [active, setActive] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const activeImage = images[active] ?? images[0];
  const hasMultiple = images.length > 1;

  function showPrevious() {
    setActive((current) => (current - 1 + images.length) % images.length);
  }
  function showNext() {
    setActive((current) => (current + 1) % images.length);
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  }
  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const startX = touchStartX.current;
    touchStartX.current = null;
    if (startX === null || !hasMultiple) return;
    const endX = event.changedTouches[0]?.clientX ?? startX;
    const delta = endX - startX;
    const SWIPE_THRESHOLD = 40;
    if (delta > SWIPE_THRESHOLD) showPrevious();
    else if (delta < -SWIPE_THRESHOLD) showNext();
  }

  if (images.length === 0) {
    return (
      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/40 text-muted-foreground sm:aspect-[16/9]">
        <ImageOff className="size-8" aria-hidden="true" />
        <p className="text-sm font-medium">No photos yet</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div
        className="relative aspect-[4/3] touch-pan-y overflow-hidden rounded-2xl bg-muted ring-1 ring-border/60 sm:aspect-[16/9]"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {activeImage && (
          <Image
            key={activeImage}
            src={activeImage}
            alt={`${title} — photo ${active + 1} of ${images.length}`}
            fill
            sizes="(min-width: 1024px) 60vw, 100vw"
            priority
            className="object-cover"
          />
        )}

        {hasMultiple && (
          <>
            <span
              className="pointer-events-none absolute right-2.5 bottom-2.5 rounded-full bg-foreground/70 px-2 py-0.5 text-[11px] font-medium tabular-nums text-background backdrop-blur-sm"
              aria-hidden="true"
            >
              {active + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={showPrevious}
              aria-label={`Previous photo, ${active === 0 ? images.length : active} of ${images.length}`}
              className="absolute top-1/2 left-2 flex size-8 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm outline-none transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={showNext}
              aria-label={`Next photo, ${active + 2 > images.length ? 1 : active + 2} of ${images.length}`}
              className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm outline-none transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {hasMultiple && (
        <div
          className="-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-0.5"
          role="tablist"
          aria-label="Product photos"
        >
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              role="tab"
              aria-selected={index === active}
              onClick={() => setActive(index)}
              aria-label={`Show photo ${index + 1} of ${images.length}`}
              className={cn(
                "relative aspect-square w-16 shrink-0 snap-start overflow-hidden rounded-lg ring-2 transition-all sm:w-[4.5rem]",
                index === active
                  ? "ring-primary"
                  : "ring-transparent opacity-70 hover:opacity-100 hover:ring-border",
              )}
            >
              <Image src={image} alt="" fill sizes="72px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
