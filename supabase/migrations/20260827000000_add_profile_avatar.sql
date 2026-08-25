-- Profile & Navigation polish batch: profile picture support.
--
-- Adds `public.profiles.avatar_url` and a dedicated `avatars` Storage
-- bucket. Mirrors the existing `listing-images` bucket's already-reviewed
-- pattern exactly (see
-- 20260821000000_create_listing_images_storage_bucket.sql): public read
-- (avatars are not sensitive data, and this avoids needing signed-URL
-- machinery just to render an `<img>`), strictly owner-scoped write
-- (insert/update/delete), enforced by the first path segment matching
-- auth.uid() — never by trusting a client-supplied user id.
--
-- Does not touch auth.users, does not add a new RLS policy on
-- public.profiles itself (its existing "own row" / "public if you own a
-- published listing" SELECT policies and "own row" INSERT/UPDATE policies
-- already govern every column on that table, avatar_url included — RLS
-- applies per row, not per column).

alter table public.profiles add column if not exists avatar_url text;

comment on column public.profiles.avatar_url is
  'Public Storage URL for the user''s profile picture, or null if unset. Same visibility as display_name — governed by the existing profiles RLS policies (see 20260823000000_create_profiles.sql), not a new one.';

-- ---------------------------------------------------------------------------
-- avatars Storage bucket
--
-- Path convention: objects are stored as {userId}/{random}.{extension} — a
-- single top-level folder per user (no listing/index nesting needed, unlike
-- listing-images), which is also what the RLS policies below check against
-- auth.uid(). The actual filename is server/client-generated (never taken
-- verbatim from user input), so there's no path-traversal/injection surface.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true, -- public read: same reasoning as listing-images — this is public-facing profile content, not private data.
  15728640, -- 15 MB per file — a generous backstop, not the primary size control (the client resizes/compresses before upload — see resizeAvatarFile() in avatar-upload.tsx). Deliberately not a small limit: a normal, un-resized phone photo must never be rejected here. Matches MAX_AVATAR_SIZE_BYTES in src/lib/profiles/validation.ts.
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Public can read avatars"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'avatars');

create policy "Users can upload their own avatar"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can update their own avatar"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete their own avatar"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
