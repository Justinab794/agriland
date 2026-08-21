-- Phase 2B: Supabase Storage bucket for listing photos.
--
-- No storage bucket existed before this (see docs/DATABASE.md from Phase
-- 2A) — the "List Your Land" form needs somewhere to put uploaded photos
-- before public.listing_images can reference them. Does not touch
-- public.listings, public.listing_images, or any auth.* table.
--
-- Path convention: objects are stored as
--   {ownerId}/{listingId}/{index}-{random}.{extension}
-- (owner/listing already scope the bucket name "listing-images", so no
-- redundant "listings/" prefix inside the path). owner_id is always the
-- first path segment, which is what the RLS policies below check against
-- auth.uid() — the actual filename is server-generated (never taken
-- verbatim from user input), so there's no path-traversal/injection surface.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-images',
  'listing-images',
  true, -- public read: listing photos are public marketing content once a listing is published, same as the Unsplash placeholders they replace.
  5242880, -- 5 MB per file, enforced by Storage itself as well as the upload Server Action.
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- SELECT: the bucket is public, so the public object URL already bypasses
-- RLS entirely. This policy only matters for API-level reads (e.g. `.list()`
-- via the Supabase client), which do still go through RLS regardless of the
-- bucket's public flag — kept permissive to match the bucket's public intent.
create policy "Public can read listing images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'listing-images');

-- INSERT: a signed-in user may only upload into their own top-level folder
-- (first path segment = their own auth.uid()). Ownership of the specific
-- listing folder underneath is enforced application-side, at the point the
-- listing row is created with owner_id = auth.uid() — see
-- src/lib/listings/actions.ts.
create policy "Owners can upload their own listing images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- UPDATE: same ownership rule, for completeness (the app does not currently
-- overwrite/replace an uploaded object, but a future "replace photo" feature
-- would rely on this rather than needing a new policy).
create policy "Owners can update their own listing images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- DELETE: same ownership rule. Used for cleanup when a listing_images row
-- fails to insert after a successful upload (see uploadListingImage /
-- deleteListingImageObject in src/lib/supabase/storage.ts).
create policy "Owners can delete their own listing images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
