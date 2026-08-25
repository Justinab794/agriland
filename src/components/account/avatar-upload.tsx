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

    let uploaded;
    try {
      uploaded = await uploadAvatarFromBrowser(userId, file);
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
          JPEG, PNG, or WEBP, up to {MAX_AVATAR_SIZE_BYTES / (1024 * 1024)}MB.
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
