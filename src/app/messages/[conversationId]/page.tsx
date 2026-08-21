import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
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
      <SiteHeader />
      <main className="flex flex-1 flex-col py-6 sm:py-8">
        <Container className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4">
          <Link
            href="/messages"
            className="flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Messages
          </Link>

          <div className="flex items-center gap-3 rounded-xl border border-border/80 p-3">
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
      <SiteFooter />
    </>
  );
}
