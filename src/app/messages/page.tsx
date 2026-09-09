import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { ConversationList, type ConversationListItem } from "@/components/messaging/conversation-list";
import { getUnreadMessageCounts, getUserConversations } from "@/lib/messaging/queries";
import { getPublicProfilesByIds } from "@/lib/profiles/queries";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Messages",
};

/**
 * Phase 3B-3: the real messaging UI, built entirely on the Phase 3B-2
 * backend (src/lib/messaging/) — this page adds presentation only, no new
 * database access or RLS. Distinct from the existing Enquiries system —
 * still present (public.enquiries, ContactOwnerDialog), just no longer
 * exposed as its own destination on /account (polish batch) — see
 * CLAUDE.md.
 *
 * Protected the same way as every other authenticated route: `getAuthUser()`
 * → redirect to `/login` if signed out. `getUserConversations` is already
 * scoped to `auth.uid()` via RLS, so this only ever shows conversations the
 * signed-in user actually participates in.
 */
export default async function MessagesPage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login?redirectTo=%2Fmessages");
  }

  // Fired concurrently — getUnreadMessageCounts only needs user.id, not the
  // conversations list, so there's no reason to sequence it after
  // getUserConversations. Reuses the same query already added for the
  // mobile nav badge; no second unread-count source.
  const [conversations, unreadCounts] = await Promise.all([
    getUserConversations(user.id),
    getUnreadMessageCounts(user.id),
  ]);

  // Profile & Navigation polish batch: one batched profiles query for every
  // conversation's other participant, replacing what was previously one
  // getPublicDisplayName() call per conversation (a real N+1 — see
  // getPublicProfilesByIds' own doc comment). Also picks up avatarUrl for
  // free, in the same query, rather than a second round trip.
  const otherIds = conversations.map((conversation) =>
    conversation.buyerId === user.id ? conversation.ownerId : conversation.buyerId,
  );
  let profilesById: Map<string, { displayName: string | null; avatarUrl: string | null }>;
  try {
    profilesById = await getPublicProfilesByIds(otherIds);
  } catch (error) {
    console.error("MessagesPage: failed to load profiles", error);
    profilesById = new Map();
  }

  const items: ConversationListItem[] = conversations.map((conversation, index) => {
    const otherId = otherIds[index];
    const profile = otherId ? profilesById.get(otherId) : undefined;
    return {
      conversation,
      otherDisplayName: profile?.displayName ?? null,
      otherAvatarUrl: profile?.avatarUrl ?? null,
      unreadCount: unreadCounts.byConversationId[conversation.id] ?? 0,
    };
  });

  return (
    <>
      <main className="flex-1 py-8 sm:py-10">
        <Container className="mx-auto flex max-w-md flex-col gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Messages</h1>
            <p className="mt-1 text-muted-foreground">
              Conversations with buyers and owners about your properties.
            </p>
          </div>

          <ConversationList items={items} currentUserId={user.id} />
        </Container>
      </main>
    </>
  );
}
