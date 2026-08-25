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
import { getConversation, getConversationMessages } from "@/lib/messaging/queries";
import { getPublicProfile } from "@/lib/profiles/queries";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Conversation",
};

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
 * Phase 3B-11 (perf batch 4): waterfall reduced from 5 sequential stages
 * to 2. `getAuthUser()`/`getConversation()` are independent (the latter
 * doesn't take `user` as a parameter — RLS scopes it on its own) and now
 * run in parallel. `markConversationMessagesRead()` no longer runs as its
 * own trailing sequential step — it depends on nothing fetched below, so
 * it's started immediately and awaited *alongside* the listing/profile/
 * messages/images work instead of after it, absorbing its cost into the
 * existing critical path instead of adding to it. It is NOT converted to
 * a fire-and-forget call: an un-awaited promise in a Server Component
 * isn't guaranteed to finish before a serverless function is torn down,
 * and Next's `after()` API — the supported tool for exactly that — can't
 * be used here, because `after()` forbids calling `cookies()` from a
 * Server Component's callback, and this action transitively calls
 * `cookies()` via `getAuthUser()`/the Supabase server client on every
 * call. Genuinely awaiting it, just concurrently, is what's actually safe.
 * `getListingImages` now starts the instant `listing` resolves, instead of
 * waiting for the (unrelated) profile/messages fetches to finish too.
 * No query, action, or RLS policy was modified — same functions, same
 * calls, only the ordering changed.
 */
export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;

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

  const listingPromise = getListingById(conversation.listingId);
  const otherProfilePromise = getPublicProfile(otherId).catch((error: unknown) => {
    console.error("ConversationPage: failed to load profile", error);
    return null;
  });
  const messagesPromise = getConversationMessages(conversationId);

  const listing = await listingPromise;
  const imagesPromise = listing ? getListingImages(listing.id) : Promise.resolve([]);

  const [images, otherProfile, messages] = await Promise.all([
    imagesPromise,
    otherProfilePromise,
    messagesPromise,
    markReadPromise,
  ]);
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
              {listing ? (
                <Link
                  href={`/listings/view/${listing.id}`}
                  className="block truncate text-sm text-muted-foreground transition-colors hover:text-primary hover:underline"
                >
                  {listing.title} · {formatPriceRecord(listing)}
                </Link>
              ) : (
                <p className="truncate text-sm text-muted-foreground">Listing no longer available</p>
              )}
            </div>
          </div>

          <MessageThread
            conversationId={conversation.id}
            currentUserId={user.id}
            initialMessages={messages}
          />
        </Container>
      </main>
    </>
  );
}
