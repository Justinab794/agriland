import { ImageOff, type LucideIcon } from "lucide-react";
import Image from "next/image";

/**
 * Compact record thumbnail for the admin Land/Product/Equipment cards —
 * real Storage-hosted photos only (`coverImageUrl`, sourced from each
 * domain's existing `*_images` table — see `getCoverImagesByListingId`/
 * `getCoverImagesByProductId` in `src/lib/admin/{land,products,equipment-services}.ts`).
 * Never a fabricated or remote placeholder image — a record with no
 * uploaded photos shows a plain neutral icon tile instead, exactly like
 * `MyListingRow`'s existing fallback pattern.
 */
export function AdminRecordThumbnail({
  src,
  alt,
  fallbackIcon: FallbackIcon = ImageOff,
}: {
  src: string | null;
  alt: string;
  fallbackIcon?: LucideIcon;
}) {
  return (
    <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted shadow-sm ring-1 ring-foreground/10 sm:size-18">
      {src ? (
        <Image src={src} alt={alt} fill sizes="72px" className="object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground/40">
          <FallbackIcon className="size-5" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
