/**
 * Client + server validation for profile picture uploads (Profile &
 * Navigation polish batch). Mirrors `src/lib/listings/validation.ts`'s
 * image constants exactly in shape — kept as its own small module rather
 * than imported cross-domain, since avatars belong to the profiles domain,
 * not listings.
 */

// A generous backstop against pathological input (e.g. a mislabeled huge
// file), not the primary size control — the actual defense against large
// phone-camera photos is client-side resizing before upload (see
// `resizeAvatarFile` in avatar-upload.tsx), which routinely brings a
// multi-megabyte photo down to well under 1 MB before it ever reaches this
// check. Deliberately not a small limit like the previous 2 MB: a normal,
// un-resized phone photo must never be rejected here. Matches the
// "avatars" bucket's own file_size_limit (see the migration) — keep both
// in sync if this ever changes.
export const MAX_AVATAR_SIZE_BYTES = 15 * 1024 * 1024;
export const ALLOWED_AVATAR_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export function isValidAvatarFile(file: File): boolean {
  return (
    (ALLOWED_AVATAR_MIME_TYPES as readonly string[]).includes(file.type) &&
    file.size > 0 &&
    file.size <= MAX_AVATAR_SIZE_BYTES
  );
}
