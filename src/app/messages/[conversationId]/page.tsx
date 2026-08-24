import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { MessageThread } from "@/components/messaging/message-thread";
import { formatPriceRecord } from "@/lib/listings/format";
import { getListingById, getListingImages } from "@/lib/listings/queries";
import { markConversationMessagesRead } from "@/lib/messaging/actions";
import { getConversation, getConversationMessages } from "@/lib/messaging/queries";
import { getPublicDisplayName } from "@/lib/profiles/queries";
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
 */
export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  const conversation = await getConversation(conversationId);
  if (!conversation || (conversation.buyerId !== user.id && conversation.ownerId !== user.id)) {
    notFound();
  }

  const otherId = conversation.buyerId === user.id ? conversation.ownerId : conversation.buyerId;

  const [listing, otherDisplayName, messages] = await Promise.all([
    getListingById(conversation.listingId),
    getPublicDisplayName(otherId).catch((error: unknown) => {
      console.error("ConversationPage: failed to load display name", error);
      return null;
    }),
    getConversationMessages(conversationId),
  ]);

  const images = listing ? await getListingImages(listing.id) : [];
  const thumbnail = images[0]?.imageUrl ?? null;

  // Best-effort: viewing a conversation marks the other participant's
  // messages read. Never blocks rendering the thread on failure.
  try {
    await markConversationMessagesRead(conversationId);
  } catch (error) {
    console.error("ConversationPage: failed to mark messages read", error);
  }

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
            {thumbnail && (
              <Image
                src={thumbnail}
                alt=""
                width={56}
                height={56}
                className="size-14 shrink-0 rounded-lg object-cover"
              />
            )}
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
