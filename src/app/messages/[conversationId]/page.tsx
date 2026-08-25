import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { MessageThread } from "@/components/messaging/message-thread";
import { UserAvatar } from "@/components/profiles/user-avatar";
import { formatPriceRecord } from "@/lib/listings/format";
import { getListingById, getListingImages } from "@/lib/listings/queries";
import { markConversationMessagesRead } from "@/lib/messaging/actions";
import {
  getConversation,
  getConversationMessages,
  isListingOwnedByParticipant,
} from "@/lib/messaging/queries";
import type { Message } from "@/lib/messaging/types";
import { getPublicProfile } from "@/lib/profiles/queries";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Conversation",
};

/** The most recent listing any message in `messages` references, or `null` if none do. `messages` is already chronological (oldest first — see `getConversationMessages`), so this scans from the end. */
function latestListingIdFromMessages(messages: Message[]): string | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const listingId = messages[i]?.listingId;
    if (listingId) return listingId;
  }
  return null;
}

/**
 * One conversation's detail view (Phase 3B-3). Reuses the real
 * `getConversation`/`getConversationMessages` queries and the real
 * `markConversationMessagesRead` Server Action unchanged — this page is
 * presentation only.
 *
 * Membership is checked twice, deliberately: `getConversation` already
 * returns `null` under RLS for a non-participant, but the explicit
 * `buyerId`/`ownerId` check below makes the 404 immediate and legible here
 * too, matching the same belt-and-suspenders style already used inside
 * `sendMessage`/`markConversationMessagesRead` themselves.
 *
 * Phase 3B-6: WhatsApp-style pinned layout — `<main>` is given a real
 * bounded height (`100dvh` minus `SiteHeader`'s own `h-14 md:h-20`, so
 * there is no ancestor left unconstrained for the page to grow into). The
 * footer is skipped on this route specifically — see
 * `ConditionalSiteFooter` (Phase 3B-8, mounted from the root layout) — a
 * chat screen has no room in its height budget for a marketing footer.
 * Only `MessageThread`'s inner message list scrolls — see its own
 * `min-h-0` wrapper there. `SiteHeader` itself is now rendered by the root
 * layout (Phase 3B-8), not this page — only `<main>` remains here.
 *
 * "Unify conversations by participant pair" batch: a conversation no
 * longer has one fixed listing (see `Conversation.listingId`'s own doc
 * comment), so the header's property card is now resolved from context
 * instead of read directly off the conversation (this page no longer
 * calls `getListingById(conversation.listingId)` anywhere — that field is
 * deprecated, see its own doc comment):
 *   - an explicit `?listingId=` query param — set by `MessageOwnerButton`
 *     when the visit started from a specific property — takes priority,
 *     but only once verified to belong to one of this conversation's two
 *     participants (`isListingOwnedByParticipant`); a manually-edited URL
 *     pointing at an unrelated person's listing is discarded entirely,
 *     never shown as this thread's context and never passed to
 *     `MessageThread` as something to tag outgoing messages with — the
 *     same validation `sendMessage` itself independently re-applies
 *     server-side regardless of what this page does or doesn't catch;
 *   - otherwise, the most recent listing this conversation's own messages
 *     actually reference (derived from `messages`, already fetched below —
 *     no extra query for this fallback case). Every message's own
 *     `listing_id` is already guaranteed to belong to one of the two
 *     participants — by `sendMessage`'s validation for anything sent after
 *     this batch, and by construction for anything backfilled from the
 *     pre-existing one-listing-per-conversation data — so this fallback
 *     needs no separate validation of its own.
 * When neither resolves to anything, the header shows just the person —
 * no property card, and no "no longer available" placeholder either,
 * since there was never a property to begin with.
 */
export default async function ConversationPage({
  params,
  searchParams,
}: {
  params: Promise<{ conversationId: string }>;
  searchParams: Promise<{ listingId?: string }>;
}) {
  const { conversationId } = await params;
  const { listingId: explicitListingId } = await searchParams;

  const [user, conversation] = await Promise.all([
    getAuthUser(),
    getConversation(conversationId),
  ]);
  if (!user) {
    redirect("/login");
  }
  if (!conversation || (conversation.buyerId !== user.id && conversation.ownerId !== user.id)) {
    notFound();
  }

  const otherId = conversation.buyerId === user.id ? conversation.ownerId : conversation.buyerId;

  // Best-effort, but not fire-and-forget: started here so it runs
  // concurrently with the fetches below rather than as an extra sequential
  // step after them. Still genuinely awaited (via the final Promise.all)
  // so it's guaranteed to complete before the response finishes — see the
  // doc comment above for why a bare un-awaited call or `after()` aren't
  // safe substitutes here.
  const markReadPromise = markConversationMessagesRead(conversationId).catch((error: unknown) => {
    console.error("ConversationPage: failed to mark messages read", error);
  });

  const otherProfilePromise = getPublicProfile(otherId).catch((error: unknown) => {
    console.error("ConversationPage: failed to load profile", error);
    return null;
  });
  const messagesPromise = getConversationMessages(conversationId);
  // Only fetched here when the visit came with explicit context — the
  // fallback (deriving a listing id from the messages themselves) can't
  // start until `messages` has resolved, so it happens after this
  // Promise.all instead of inside it.
  const explicitListingPromise = explicitListingId
    ? getListingById(explicitListingId).catch((error: unknown) => {
        console.error("ConversationPage: failed to load explicit listing context", error);
        return null;
      })
    : Promise.resolve(null);

  const [messages, otherProfile, explicitListingRaw] = await Promise.all([
    messagesPromise,
    otherProfilePromise,
    explicitListingPromise,
    markReadPromise,
  ]);

  // A ?listingId= only counts as this thread's context once verified to
  // belong to one of its two participants — see the doc comment above.
  const explicitListing =
    explicitListingRaw && isListingOwnedByParticipant(conversation, explicitListingRaw.ownerId)
      ? explicitListingRaw
      : null;
  // Mirrors `explicitListing`, not the raw query param — this is what
  // `MessageThread` receives for tagging outgoing messages, so a
  // discarded/invalid context never gets attached to anything the user
  // sends, and never causes `sendMessage`'s own validation to reject an
  // otherwise-normal message the user only wanted to send without any
  // property context at all.
  const activeListingId = explicitListing ? (explicitListingId ?? null) : null;

  let displayListing = explicitListing;
  let displayListingId = explicitListing ? (explicitListingId ?? null) : null;
  if (!displayListing) {
    displayListingId = latestListingIdFromMessages(messages);
    if (displayListingId) {
      displayListing = await getListingById(displayListingId).catch((error: unknown) => {
        console.error("ConversationPage: failed to load fallback listing context", error);
        return null;
      });
    }
  }

  const images = displayListing ? await getListingImages(displayListing.id) : [];
  const thumbnail = images[0]?.imageUrl ?? null;
  const otherDisplayName = otherProfile?.displayName ?? null;

  return (
    <>
      {/*
        Bounded to exactly the viewport height minus SiteHeader's own bar
        (h-14 mobile / h-20 desktop, see header-shell.tsx), so this is the
        only place height needs to be accounted for — no ancestor is left
        free to grow. `pb-*` on mobile reserves space for MobileBottomNav,
        which is `fixed`/overlaid (not in normal flow) and would otherwise
        sit on top of the composer; removed entirely on desktop, where that
        nav doesn't render (`md:hidden` in mobile-bottom-nav.tsx).
      */}
      <main className="flex h-[calc(100dvh-3.5rem)] flex-col overflow-hidden pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:h-[calc(100dvh-5rem)] md:pb-0">
        <Container className="mx-auto flex w-full max-w-2xl min-h-0 flex-1 flex-col gap-3 overflow-hidden pt-4">
          <Link
            href="/messages"
            className="flex w-fit shrink-0 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Messages
          </Link>

          <div className="flex shrink-0 items-center gap-3 rounded-xl border border-border/80 p-3">
            <div className="relative shrink-0">
              <UserAvatar avatarUrl={otherProfile?.avatarUrl} name={otherDisplayName} size="lg" />
              {thumbnail && (
                <Image
                  src={thumbnail}
                  alt=""
                  width={24}
                  height={24}
                  className="absolute -right-1 -bottom-1 size-6 rounded-md object-cover ring-2 ring-background"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-foreground">
                {otherDisplayName ?? "AgriLand member"}
              </p>
              {displayListing ? (
                <Link
                  href={`/listings/view/${displayListing.id}`}
                  className="block truncate text-sm text-muted-foreground transition-colors hover:text-primary hover:underline"
                >
                  {displayListing.title} · {formatPriceRecord(displayListing)}
                </Link>
              ) : (
                displayListingId && (
                  <p className="truncate text-sm text-muted-foreground">Listing no longer available</p>
                )
              )}
            </div>
          </div>

          <MessageThread
            conversationId={conversation.id}
            currentUserId={user.id}
            initialMessages={messages}
            activeListingId={activeListingId}
          />
        </Container>
      </main>
    </>
  );
}
