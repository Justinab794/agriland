"use client";

import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/utils";

export function ImageGallery({ images, title }: { images: string[]; title: string }) {
  const [active, setActive] = useState(0);
  const activeImage = images[active] ?? images[0];

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-muted">
        {activeImage && (
          <Image
            src={activeImage}
            alt={`${title} — photo ${active + 1}`}
            fill
            sizes="(min-width: 1024px) 66vw, 100vw"
            priority
            className="object-cover"
          />
        )}
      </div>
      {images.length > 1 && (
        // Phase 3A fix: this row of fixed-width (w-20) thumbnails has no
        // upper bound on total width — with enough photos it used to
        // overflow its container and, with nothing to contain that
        // overflow, drag the *entire page* into horizontal scroll on
        // mobile. `overflow-x-auto` makes the excess scroll inside this
        // row's own bounds instead of pushing outward; touch/trackpad
        // scrolling works automatically once a native scroll container
        // exists, no extra plumbing needed.
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setActive(index)}
              className={cn(
                "relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-lg ring-2 transition-all",
                index === active ? "ring-primary" : "ring-transparent hover:ring-border",
              )}
              aria-label={`View photo ${index + 1}`}
              aria-current={index === active}
            >
              <Image src={image} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
