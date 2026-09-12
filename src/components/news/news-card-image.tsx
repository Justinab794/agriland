"use client";

import { Newspaper } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

/**
 * The only client-side leaf in the news card — isolated so `NewsCard`
 * itself can stay a plain server component. Tracks a load-error flag so a
 * broken/expired third-party image URL swaps to a compact placeholder
 * instead of ever showing a broken image area. `unoptimized` is required
 * (not just convenient): article images come from arbitrary third-party
 * publisher domains unknown at build time, so they can't be added to
 * `next.config`'s image `remotePatterns` allowlist — `unoptimized` skips
 * that check entirely for exactly this "arbitrary external host" case,
 * same as any other externally-hosted image this app already can't run
 * through the Next.js image optimizer.
 */
export function NewsCardImage({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex size-full items-center justify-center text-muted-foreground/40">
        <Newspaper className="size-5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt=""
      fill
      sizes="(min-width: 640px) 96px, 80px"
      unoptimized
      className="object-cover"
      onError={() => setFailed(true)}
    />
  );
}
