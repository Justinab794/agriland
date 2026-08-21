-- Phase 2E: real Contact Owner — enquiries.
--
-- Creates `public.enquiries`, a lightweight lead/contact record — NOT a
-- chat/messaging system. Does not touch `public.listings`,
-- `public.listing_images`, `public.saved_listings`, `public.profiles`, or
-- any `auth.*` table.
--
-- No owner_id column: listing ownership is derived via a join against
-- public.listings.owner_id in the RLS policies below, matching the
-- precedent set for public.listing_images in Phase 2A (avoid duplicating
-- owner_id onto a child table when it can be derived from its parent).
--
-- sender_name / sender_contact are captured on the row itself, provided
-- voluntarily by the sender for this specific enquiry — not read from
-- auth.users, which has no safe RLS-respecting read path from this app and
-- is never queried by this feature (no SUPABASE_SECRET_KEY is used).

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,

  sender_name text not null check (char_length(sender_name) between 1 and 120),
  sender_contact text not null check (char_length(sender_contact) between 1 and 200),
  message text not null check (char_length(message) between 1 and 2000),

  status text not null default 'new' check (status in ('new', 'read', 'closed')),

  created_at timestamptz not null default now()
);

comment on table public.enquiries is
  'A buyer/renter expressing interest in a listing — a lead record, not a chat system. One row per submitted enquiry.';
comment on column public.enquiries.sender_contact is
  'Phone or email, entered by the sender for this enquiry. Never derived from auth.users (no safe read path for that without a service-role client, which this feature does not use).';
comment on column public.enquiries.status is
  'new: unread by the owner. read: owner has seen it. closed: owner considers it resolved. No further workflow beyond this — not a chat/thread system.';

-- ---------------------------------------------------------------------------
-- Indexes
--
-- Both real access patterns join against listings: "enquiries for my
-- listings" (owner inbox) and "my submitted enquiries" (sender view). A
-- single index on (listing_id, created_at) covers the former including
-- ordering; sender_id is indexed separately for the latter.
-- ---------------------------------------------------------------------------

create index if not exists idx_enquiries_listing_id_created_at
  on public.enquiries (listing_id, created_at desc);
create index if not exists idx_enquiries_sender_id_created_at
  on public.enquiries (sender_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.enquiries enable row level security;

-- A signed-in user may submit an enquiry only as themselves, and only
-- against a listing that is actually published (can't enquire about a
-- listing they shouldn't be able to see in the first place).
create policy "Users can create enquiries for published listings"
  on public.enquiries
  for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.listings l
      where l.id = enquiries.listing_id
        and l.status = 'published'
    )
  );

-- A listing owner can read enquiries received for their own listings.
create policy "Owners can read enquiries for their own listings"
  on public.enquiries
  for select
  to authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = enquiries.listing_id
        and l.owner_id = auth.uid()
    )
  );

-- A sender can read their own submitted enquiries. Combined with the
-- policy above (both permissive SELECT policies for the same command are
-- OR'd together), a user who is both the sender of one enquiry and the
-- owner receiving another sees exactly the union of both.
create policy "Senders can read their own enquiries"
  on public.enquiries
  for select
  to authenticated
  using (sender_id = auth.uid());

-- A listing owner can update enquiries on their own listings (used to mark
-- one "read"/"closed"). This policy only scopes which ROWS are reachable —
-- it does not by itself restrict which COLUMNS can be changed on a
-- reachable row. Column-level protection is enforced separately by the
-- column-scoped GRANT UPDATE (status) at the bottom of this file: Postgres
-- checks column privileges before RLS is even evaluated, so an UPDATE whose
-- SET clause touches listing_id/sender_id/sender_name/sender_contact/
-- message/created_at is rejected outright, regardless of this policy.
create policy "Owners can update the status of their own listings' enquiries"
  on public.enquiries
  for update
  to authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = enquiries.listing_id
        and l.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.listings l
      where l.id = enquiries.listing_id
        and l.owner_id = auth.uid()
    )
  );

-- No DELETE policy: an owner "closes" an enquiry via status, they don't
-- delete the record (same soft-state principle as public.listings' status
-- column — see docs/DATABASE.md).

-- No anonymous access at all: signed-out visitors can neither read nor
-- write enquiries.

grant select, insert on public.enquiries to authenticated;

-- Column-scoped UPDATE grant: `authenticated` may only ever SET `status`.
-- This is a hard database-level guarantee, independent of the UPDATE
-- policy's row-scoping above and independent of application code — even a
-- compromised or buggy client cannot modify listing_id, sender_id,
-- sender_name, sender_contact, message, or created_at via UPDATE, because
-- Postgres never grants the privilege to write those columns at all.
grant update (status) on public.enquiries to authenticated;
