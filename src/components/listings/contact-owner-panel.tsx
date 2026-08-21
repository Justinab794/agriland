import { BookmarkButton } from "@/components/listings/bookmark-button";
import { ContactOwnerDialog } from "@/components/listings/contact-owner-dialog";

/**
 * Owner/contact panel for a real listing. Phase 2D built this as an honest
 * placeholder (no `profiles`/`enquiries` tables existed yet, so "Contact
 * Owner" could only say messaging wasn't available, and clicking it saved
 * the listing as a stand-in action). Phase 2E replaces both gaps for real:
 * `ownerDisplayName` comes from `public.profiles` (falling back to
 * "AgriLand member" — never fabricated — when the owner hasn't set one, or
 * has no published listing yet), and `ContactOwnerDialog` creates a real
 * `public.enquiries` row. The old auto-bookmark-on-contact side effect is
 * gone — contacting an owner no longer silently saves the listing too.
 */
export function ContactOwnerPanel({
  listingId,
  isAuthenticated,
  ownerDisplayName,
}: {
  listingId: string;
  isAuthenticated: boolean;
  ownerDisplayName: string | null;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/80 p-5">
      <div>
        <p className="text-sm text-muted-foreground">Listed by</p>
        <p className="font-medium text-foreground">{ownerDisplayName ?? "AgriLand member"}</p>
      </div>

      <div className="flex items-center gap-2">
        <ContactOwnerDialog listingId={listingId} isAuthenticated={isAuthenticated} />
        <BookmarkButton slug={listingId} isAuthenticated={isAuthenticated} size="icon" />
      </div>
    </div>
  );
}
