"use client";

import { Camera, Loader2, X } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import { UserAvatar } from "@/components/profiles/user-avatar";
import { removeAvatarAction, updateAvatarAction } from "@/lib/profiles/actions";
import { isValidAvatarFile, MAX_AVATAR_SIZE_BYTES } from "@/lib/profiles/validation";
import {
  deleteAvatarObjectFromBrowser,
  uploadAvatarFromBrowser,
} from "@/lib/supabase/storage-client";

// Longest edge a stored avatar ever needs — plenty for the largest size
// it's actually displayed at (UserAvatar's "xl" is 80px; browsers may
// render at up to ~2x device pixel ratio, so 1024px has generous headroom)
// while keeping a resized phone photo small regardless of the original's
// resolution.
const AVATAR_MAX_DIMENSION = 1024;
const AVATAR_JPEG_QUALITY = 0.85;

/**
 * Downscales/recompresses a selected photo before it's uploaded, using the
 * browser's own Canvas API — no new dependency. This, not
 * `MAX_AVATAR_SIZE_BYTES`, is the real defense against large phone-camera
 * originals: a typical multi-megabyte photo comes out well under 1 MB after
 * this, regardless of how large the original was. Falls back to the
 * original, unresized file (never throws, never blocks the upload) if
 * anything about this fails — an old/unusual browser without Canvas
 * support, or a `File` `createImageBitmap` can't decode — since resizing is
 * a nice-to-have, not a correctness requirement; `isValidAvatarFile`'s
 * MIME/size checks already ran before this is called either way. Never
 * returns a larger file than it started with.
 */
async function resizeAvatarFile(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, AVATAR_MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, file.type, AVATAR_JPEG_QUALITY),
    );
    if (!blob || blob.size >= file.size) return file;

    return new File([blob], file.name, { type: file.type });
  } catch (error) {
    console.error("AvatarUpload: resize failed, uploading original file", error);
    return file;
  }
}

/**
 * Profile picture upload/change/remove (Profile & Navigation polish batch).
 * Same client-upload-then-server-action shape already proven for listing
 * photos and Edit Listing's image changes: the file goes straight to
 * Supabase Storage from the browser, and only the resulting URL reaches
 * `updateAvatarAction`. `avatarUrl` is held in local state seeded from the
 * server-rendered account page, so the circle updates the instant an
 * upload/removal succeeds — no full page reload.
 */
export function AvatarUpload({
  userId,
  initialAvatarUrl,
  displayName,
}: {
  userId: string;
  initialAvatarUrl: string | null;
  displayName: string | null;
}) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [pending, setPending] = useState(false);

  async function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Cleared immediately so selecting the exact same file again still fires onChange.
    event.target.value = "";
    if (!file) return;

    if (!isValidAvatarFile(file)) {
      showToast(
        `Photos must be JPEG, PNG, or WEBP and under ${MAX_AVATAR_SIZE_BYTES / (1024 * 1024)}MB.`,
      );
      return;
    }

    setPending(true);

    const resized = await resizeAvatarFile(file);

    let uploaded;
    try {
      uploaded = await uploadAvatarFromBrowser(userId, resized);
    } catch (error) {
      console.error("AvatarUpload: upload failed", error);
      setPending(false);
      showToast("Couldn't upload your photo. Please try again.");
      return;
    }

    const result = await updateAvatarAction(uploaded.publicUrl);
    setPending(false);

    if (result.ok) {
      setAvatarUrl(result.avatarUrl);
      showToast("Profile picture updated.");
    } else {
      // The upload already succeeded in Storage but never got saved to the
      // profile — clean it up rather than leaving an orphaned object.
      await deleteAvatarObjectFromBrowser(uploaded.path);
      showToast(result.message);
    }
  }

  async function handleRemove() {
    setPending(true);
    const result = await removeAvatarAction();
    setPending(false);

    if (result.ok) {
      setAvatarUrl(null);
      showToast("Profile picture removed.");
    } else {
      showToast(result.message);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0">
        <UserAvatar avatarUrl={avatarUrl} name={displayName} size="xl" />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={pending}
          aria-label={avatarUrl ? "Change profile picture" : "Upload profile picture"}
          className="absolute -right-1 -bottom-1 flex size-8 touch-manipulation items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm outline-none transition-transform hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-60"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Camera className="size-4" aria-hidden="true" />
          )}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => void handleFileSelected(event)}
          className="sr-only"
        />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-foreground">Profile picture</p>
        <p className="text-xs text-muted-foreground">
          JPEG, PNG, or WEBP. Large photos are resized automatically.
        </p>
        {avatarUrl && (
          <button
            type="button"
            onClick={() => void handleRemove()}
            disabled={pending}
            className="flex w-fit items-center gap-1 text-xs font-medium text-destructive outline-none transition-colors hover:underline disabled:pointer-events-none disabled:opacity-60"
          >
            <X className="size-3" aria-hidden="true" />
            Remove photo
          </button>
        )}
      </div>
    </div>
  );
}
