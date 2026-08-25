/**
 * Client + server validation for profile picture uploads (Profile &
 * Navigation polish batch). Mirrors `src/lib/listings/validation.ts`'s
 * image constants exactly in shape — kept as its own small module rather
 * than imported cross-domain, since avatars have a smaller size limit and
 * belong to the profiles domain, not listings.
 */

export const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024; // matches the "avatars" bucket's file_size_limit
export const ALLOWED_AVATAR_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export function isValidAvatarFile(file: File): boolean {
  return (
    (ALLOWED_AVATAR_MIME_TYPES as readonly string[]).includes(file.type) &&
    file.size > 0 &&
    file.size <= MAX_AVATAR_SIZE_BYTES
  );
}
