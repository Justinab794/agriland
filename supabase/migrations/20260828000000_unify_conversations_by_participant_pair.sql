-- Unify conversations by participant pair, not listing.
--
-- Problem (see the messaging-architecture audit): public.conversations was
-- keyed by (listing_id, buyer_id) — unique (listing_id, buyer_id) — so the
-- same two people messaging about two different listings got two separate
-- conversation rows. Desired behavior is WhatsApp-style: exactly one
-- conversation per unordered pair of participants, with individual
-- messages (not the conversation) carrying which property (if any) they're
-- about.
--
-- This migration:
--   1. Adds messages.listing_id (nullable) and backfills it from each
--      message's current parent conversation — lossless, since today every
--      conversation has exactly one listing.
--   2. Merges every existing group of duplicate conversations that share
--      the same unordered (buyer_id, owner_id) pair into one canonical
--      conversation, reassigning their messages (never deleting any) and
--      preserving the max last_message_at across the merged group.
--   3. Replaces the old unique(listing_id, buyer_id) constraint with a
--      unique index on the unordered pair
--      (least(buyer_id, owner_id), greatest(buyer_id, owner_id)) — the
--      real, permanent guarantee that two people can only ever have one
--      conversation, regardless of which of them is buyer_id/owner_id on
--      that row or which listing prompted it.
--   4. Makes conversations.listing_id nullable and stops treating it as
--      required — it becomes a deprecated/legacy field (see its own
--      updated column comment below), deliberately NOT dropped yet (see
--      this batch's final report for why).
--   5. Rewrites the conversations INSERT policy, which used to validate
--      ownership through conversations.listing_id (a specific listing);
--      it now validates that owner_id genuinely owns at least one
--      published listing, generically, since a conversation is no longer
--      tied to one particular listing id. Every other RLS policy on
--      conversations/messages is unchanged — none of them ever referenced
--      listing_id in their check, so none of them needed to (see report).
--
-- Wrapped in an explicit transaction: either all of this applies, or none
-- of it does. No message row is ever deleted, and no message's read_at is
-- ever touched — unread state survives the merge exactly as-is.
--
-- IMPORTANT — PRODUCTION SAFETY: this rewrites real conversation/message
-- foreign keys. Read it fully before running it against the live project.
-- Not run automatically by anything (see docs/DATABASE.md's "Applying a
-- migration" section) — apply it by hand via the Supabase Dashboard SQL
-- Editor or `supabase db push`, the same as every other migration so far.

begin;

-- ---------------------------------------------------------------------------
-- 1. messages.listing_id
-- ---------------------------------------------------------------------------

alter table public.messages
  add column if not exists listing_id uuid references public.listings (id) on delete set null;

comment on column public.messages.listing_id is
  'Which property (if any) this specific message is about. Nullable — not every message needs property context, and a single conversation may now span many listings over its lifetime (see conversations.listing_id''s own comment below for why the property scope moved here). Backfilled once below from each message''s original parent conversation; new messages set this explicitly when sent from a listing context — see sendMessage() in src/lib/messaging/actions.ts and the listingId query param read by src/app/messages/[conversationId]/page.tsx.';

create index if not exists idx_messages_listing_id on public.messages (listing_id);

-- Backfill: every existing message inherits its parent conversation's
-- listing_id at the time of this migration. Lossless — before this
-- migration, a conversation had exactly one listing, so every one of its
-- messages was unambiguously "about" that listing.
update public.messages m
set listing_id = c.listing_id
from public.conversations c
where m.conversation_id = c.id
  and m.listing_id is null;

-- ---------------------------------------------------------------------------
-- 2. Merge duplicate conversations sharing the same unordered
--    (buyer_id, owner_id) pair.
--
-- Generic: handles any number of duplicate groups of any size, not just
-- the specific example that surfaced this bug. For each conversation row,
-- the LATERAL subquery finds the earliest-created row (ties broken by id)
-- among every row sharing its unordered pair — including itself, so a
-- conversation that is *already* the sole/canonical one for its pair maps
-- to its own id and is a no-op below.
-- ---------------------------------------------------------------------------

create temporary table _conversation_merge_map on commit drop as
select
  c.id as old_id,
  canonical.id as canonical_id
from public.conversations c
join lateral (
  select c2.id
  from public.conversations c2
  where least(c2.buyer_id, c2.owner_id) = least(c.buyer_id, c.owner_id)
    and greatest(c2.buyer_id, c2.owner_id) = greatest(c.buyer_id, c.owner_id)
  order by c2.created_at asc, c2.id asc
  limit 1
) as canonical on true;

-- 2a. Reassign every message on a duplicate conversation onto its
-- canonical conversation. Every other message column (id, sender_id,
-- body, created_at, read_at, listing_id) is left completely untouched —
-- in particular read_at is never modified here, so a message that was
-- unread before this migration is still unread after it, just filed under
-- a different (the canonical) conversation_id.
update public.messages m
set conversation_id = mm.canonical_id
from _conversation_merge_map mm
where m.conversation_id = mm.old_id
  and mm.old_id <> mm.canonical_id;

-- 2b. Bring each canonical conversation's last_message_at up to the max
-- across everything merged into it, so "ordered by last_message_at desc"
-- still reflects the true most-recent activity after the merge.
update public.conversations c
set last_message_at = merged.max_last_message_at
from (
  select mm.canonical_id, max(orig.last_message_at) as max_last_message_at
  from _conversation_merge_map mm
  join public.conversations orig on orig.id = mm.old_id
  group by mm.canonical_id
) merged
where c.id = merged.canonical_id
  and merged.max_last_message_at > c.last_message_at;

-- 2c. Delete the now-duplicate (non-canonical) conversation rows. Every
-- message that lived on one of these was already reassigned in 2a, so
-- this never deletes a message — the cascade has nothing left under it.
delete from public.conversations c
using _conversation_merge_map mm
where c.id = mm.old_id
  and mm.old_id <> mm.canonical_id;

-- ---------------------------------------------------------------------------
-- 3. Replace listing-scoped uniqueness with participant-pair uniqueness.
--
-- The original unique(listing_id, buyer_id) was declared as an unnamed
-- table constraint, so Postgres auto-named it
-- "conversations_listing_id_buyer_id_key" — standard, deterministic
-- Postgres naming for `unique (col_a, col_b)`. `if exists` makes this
-- safe even if that assumption needs re-checking against the live schema
-- before running.
-- ---------------------------------------------------------------------------

alter table public.conversations
  drop constraint if exists conversations_listing_id_buyer_id_key;

create unique index if not exists idx_conversations_unique_participant_pair
  on public.conversations (least(buyer_id, owner_id), greatest(buyer_id, owner_id));

-- ---------------------------------------------------------------------------
-- 4. conversations.listing_id becomes optional/legacy — NOT dropped here.
--
-- Deliberately kept (nullable) rather than removed in this same migration:
-- dropping it now would break any already-running server process still on
-- the previous application code (which still reads conversation.listingId
-- — see messages/[conversationId]/page.tsx) until every instance has
-- redeployed. New conversations stop setting it (see createConversation()
-- in src/lib/messaging/queries.ts); property context now lives on
-- individual messages instead. Safe to drop in a later, separate
-- migration once the new application code has been live for a while.
--
-- The foreign key's ON DELETE behavior changes from CASCADE to SET NULL
-- to match messages.listing_id's semantics: under the old, listing-scoped
-- model, cascading a whole conversation away when its one listing was
-- hard-deleted was correct; under the new model a conversation can span
-- many listings, so a single listing's hard deletion must never destroy
-- the conversation itself (real listing deletion is rare in this app —
-- see the listings migration's own "prefer archiving over hard delete"
-- comment — but this closes the correctness gap regardless).
-- ---------------------------------------------------------------------------

alter table public.conversations
  alter column listing_id drop not null;

alter table public.conversations
  drop constraint if exists conversations_listing_id_fkey,
  add constraint conversations_listing_id_fkey
    foreign key (listing_id) references public.listings (id) on delete set null;

comment on column public.conversations.listing_id is
  'Deprecated/legacy: the single listing this conversation was originally about, from when a conversation was scoped to one listing per buyer. No longer set on new conversations (see createConversation() in src/lib/messaging/queries.ts) — a conversation may now span many listings over its lifetime. See messages.listing_id for the current, per-message property context. Kept nullable rather than dropped so any not-yet-redeployed code path still works; safe to drop in a later migration once confirmed unused.';

-- ---------------------------------------------------------------------------
-- 5. RLS — conversations INSERT policy
--
-- The old policy validated ownership by checking that conversations.listing_id
-- pointed at a published listing whose owner_id matched. That check no
-- longer makes sense: new conversation rows never set listing_id (step 4).
-- The new check validates the same underlying fact generically — owner_id
-- genuinely owns at least one published listing — rather than tying it to
-- one specific listing row. This is still a real, independent database-
-- level guarantee (not just trusting the application layer), just adapted
-- to no longer require a specific listing_id to check against.
--
-- Every other policy on conversations/messages is unchanged: SELECT/UPDATE
-- on conversations, and SELECT/INSERT/UPDATE/DELETE on messages, are all
-- scoped purely by participant membership (buyer_id/owner_id/sender_id),
-- never by listing_id — confirmed by re-reading every policy in
-- 20260821220000_create_conversations_and_messages.sql and
-- 20260825000000_allow_own_message_deletion.sql before writing this
-- migration. In particular, the messages INSERT policy's `with check`
-- never inspects listing_id at all, so a client cannot use listing_id to
-- influence whether a message insert is allowed — the FK constraint added
-- in step 1 (`references public.listings (id)`) is what guarantees
-- listing_id, when set, always names a real listing.
-- ---------------------------------------------------------------------------

drop policy if exists "Buyers can start a conversation with the real listing owner" on public.conversations;

create policy "Buyers can start a conversation with the real listing owner"
  on public.conversations
  for insert
  to authenticated
  with check (
    buyer_id = auth.uid()
    and owner_id <> auth.uid()
    and exists (
      select 1 from public.listings l
      where l.owner_id = conversations.owner_id
        and l.status = 'published'
    )
  );

commit;
