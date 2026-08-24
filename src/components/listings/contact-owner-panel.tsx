import { BookmarkButton } from "@/components/listings/bookmark-button";
import { ContactOwnerDialog } from "@/components/listings/contact-owner-dialog";
import { MessageOwnerButton } from "@/components/listings/message-owner-button";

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
 *
 * Phase 3B-3: `MessageOwnerButton` adds a second, separate path — a real
 * two-way conversation via `public.conversations`/`public.messages` — below
 * the original row unchanged. `ContactOwnerDialog`'s one-shot enquiry form
 * is untouched and remains the primary "send your details" contact path.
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

      {/* Desktop-only: on mobile these three actions are already covered by
          the property page's fixed sticky bar (Save/Share/Message Owner) —
          see RealListingViewPage. Showing both would duplicate every
          action, so this row only appears once a right-side desktop panel
          actually exists to hold it. "Listed by" above stays visible on
          every breakpoint. */}
      <div className="hidden flex-col gap-2 lg:flex">
        <div className="flex items-center gap-2">
          <ContactOwnerDialog listingId={listingId} isAuthenticated={isAuthenticated} />
          <BookmarkButton slug={listingId} isAuthenticated={isAuthenticated} size="icon" />
        </div>
        <MessageOwnerButton listingId={listingId} isAuthenticated={isAuthenticated} />
      </div>
    </div>
  );
}
