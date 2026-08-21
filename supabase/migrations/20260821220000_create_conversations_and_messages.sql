-- Phase 3B-2: messaging database foundation (conversations + messages).
--
-- Creates `public.conversations` and `public.messages`. Does NOT touch
-- `public.enquiries` (the existing one-shot lead-record system, which
-- remains fully intact and unchanged), `public.listings`,
-- `public.listing_images`, `public.saved_listings`, `public.profiles`,
-- `public.reports`, `public.admins`, `public.suspended_users`, or any
-- `auth.*` table. Backend/domain foundation only — no UI, no route, no
-- navigation change ships in this phase; see src/lib/messaging/.

-- ---------------------------------------------------------------------------
-- conversations
--
-- One row per (listing, buyer) pair — a buyer has at most one conversation
-- per listing (UNIQUE below), which they may reuse for as many messages as
-- they like. `owner_id` is stored redundantly alongside `listing_id`
-- (rather than always joining through `listings` to find the owner)
-- specifically so RLS can cheaply check "is auth.uid() a participant"
-- without a nested join on every single message read — a deliberate
-- deviation from this project's usual "derive ownership via EXISTS join,
-- don't duplicate owner_id" preference (see listing_images, enquiries),
-- justified here because a conversation's owner cannot change after
-- creation (unlike a listing's images) and denormalizing it is what makes
-- the messages RLS policies below tractable.
-- ---------------------------------------------------------------------------

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  buyer_id uuid not null references auth.users (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),

  unique (listing_id, buyer_id),

  -- Structural guarantee, not just an insert-time check: no row can ever
  -- represent an owner messaging themselves about their own listing,
  -- regardless of insert path. The application layer
  -- (getOrCreateConversationForListing) also rejects this before ever
  -- attempting an insert, but this constraint is the real backstop.
  constraint conversations_owner_buyer_distinct check (owner_id <> buyer_id)
);

comment on table public.conversations is
  'One conversation thread per (listing, buyer) pair. Real two-way messaging foundation (Phase 3B-2) — distinct from public.enquiries, the existing one-shot lead-record system, which this does not replace or modify.';
comment on column public.conversations.owner_id is
  'Denormalized from listings.owner_id at creation time — the listing owner at the moment the conversation was started. Never trusted from client input: resolved server-side from the real listing row (see src/lib/messaging/queries.ts), and independently re-verified by the INSERT policy below against the real listings.owner_id.';

-- ---------------------------------------------------------------------------
-- messages
-- ---------------------------------------------------------------------------

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

comment on table public.messages is
  'Individual messages within a conversation (Phase 3B-2). No thread/reply structure beyond chronological order within one conversation_id.';

-- ---------------------------------------------------------------------------
-- Indexes
--
-- conversations: the real query patterns are "this buyer's conversations,
-- newest first" and "this owner's conversations, newest first" (both for
-- getUserConversations(), which looks up by whichever role the caller
-- has), plus a plain listing_id lookup. The UNIQUE constraint above already
-- provides a (listing_id, buyer_id) composite index for the exact-match
-- get-or-create lookup.
--
-- messages: the real query pattern is "all messages in this conversation,
-- chronological" (conversation_id, created_at) for getConversationMessages().
-- sender_id is indexed separately for any future "messages I've sent"
-- style query.
-- ---------------------------------------------------------------------------

create index if not exists idx_conversations_buyer_id_last_message_at
  on public.conversations (buyer_id, last_message_at desc);
create index if not exists idx_conversations_owner_id_last_message_at
  on public.conversations (owner_id, last_message_at desc);
create index if not exists idx_conversations_listing_id
  on public.conversations (listing_id);

create index if not exists idx_messages_conversation_id_created_at
  on public.messages (conversation_id, created_at asc);
create index if not exists idx_messages_sender_id
  on public.messages (sender_id);

-- ---------------------------------------------------------------------------
-- Row Level Security — conversations
-- ---------------------------------------------------------------------------

alter table public.conversations enable row level security;

-- SELECT: only the two participants can see a conversation.
create policy "Participants can read their own conversations"
  on public.conversations
  for select
  to authenticated
  using (buyer_id = auth.uid() or owner_id = auth.uid());

-- INSERT: a signed-in user may only create a conversation as the buyer
-- (never on someone else's behalf), and only if `owner_id` genuinely
-- matches the real, current owner of `listing_id` (and that listing is
-- actually published) — this is the database-level backstop for "never
-- trust owner_id from browser input": even a compromised or buggy client
-- cannot insert a row whose owner_id doesn't match reality, regardless of
-- what src/lib/messaging/queries.ts does or doesn't validate first.
create policy "Buyers can start a conversation with the real listing owner"
  on public.conversations
  for insert
  to authenticated
  with check (
    buyer_id = auth.uid()
    and exists (
      select 1 from public.listings l
      where l.id = conversations.listing_id
        and l.owner_id = conversations.owner_id
        and l.status = 'published'
    )
  );

-- UPDATE: either participant may touch a conversation they're part of
-- (needed so either side sending a message can bump last_message_at), but
-- the column-scoped GRANT below is the actual guarantee that buyer_id,
-- owner_id, and listing_id can never be changed by any authenticated
-- client, regardless of this policy's row-scoping — RLS alone cannot
-- express "this column is immutable," only a privilege grant can (same
-- pattern already used for reports.status — see
-- supabase/migrations/20260824010000_create_reports.sql).
create policy "Participants can update their conversation's last_message_at"
  on public.conversations
  for update
  to authenticated
  using (buyer_id = auth.uid() or owner_id = auth.uid())
  with check (buyer_id = auth.uid() or owner_id = auth.uid());

-- No DELETE policy: normal users cannot delete conversations.

grant select, insert on public.conversations to authenticated;
grant update (last_message_at) on public.conversations to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security — messages
-- ---------------------------------------------------------------------------

alter table public.messages enable row level security;

-- SELECT: only participants in the parent conversation.
create policy "Participants can read messages in their conversations"
  on public.messages
  for select
  to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.buyer_id = auth.uid() or c.owner_id = auth.uid())
    )
  );

-- INSERT: a signed-in participant may only insert a message as themselves
-- (sender_id = auth.uid(), never a client-submitted identity) into a
-- conversation they're actually part of.
create policy "Participants can send messages in their conversations"
  on public.messages
  for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.buyer_id = auth.uid() or c.owner_id = auth.uid())
    )
  );

-- UPDATE: either participant can mark a message read within a conversation
-- they're part of. As with conversations above, the column-scoped GRANT is
-- what actually prevents body/sender_id/conversation_id/created_at from
-- ever being changed by a client — this policy only governs which ROWS are
-- reachable, not which columns.
create policy "Participants can mark messages read in their conversations"
  on public.messages
  for update
  to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.buyer_id = auth.uid() or c.owner_id = auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.buyer_id = auth.uid() or c.owner_id = auth.uid())
    )
  );

-- No DELETE policy: normal users cannot delete messages.

grant select, insert on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;
