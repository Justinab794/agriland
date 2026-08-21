"use client";

import { Share2 } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";

/**
 * Shares the current page's real, canonical URL (`window.location.href` —
 * by definition the exact address the visitor is looking at, so no
 * server-side URL construction is needed) via the native Web Share API
 * where available, falling back to copying the link to the clipboard.
 *
 * Three-tier fallback, in order:
 * 1. `navigator.share` — the OS-native share sheet (WhatsApp, Messages,
 *    Telegram, etc., on supporting mobile browsers).
 * 2. `navigator.clipboard.writeText` — the modern Clipboard API.
 * 3. A temporary offscreen `<textarea>` + `document.execCommand("copy")`
 *    — deprecated but still broadly supported, and critically doesn't
 *    require a secure context. Both the Web Share API and
 *    `navigator.clipboard` are unavailable over plain HTTP (e.g. the
 *    LAN-IP dev testing this project already relies on —
 *    `http://192.168.0.3:3000`, see next.config.ts's `allowedDevOrigins`),
 *    so without this tier "Share" would silently do nothing during that
 *    exact manual-testing workflow.
 *
 * A user dismissing the native share sheet rejects the `navigator.share()`
 * promise with an `AbortError` — that's a cancellation, not a failure, and
 * is deliberately not shown as an error.
 */
export function ShareListingButton({
  title,
  shareText,
}: {
  title: string;
  shareText: string;
}) {
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);

  function copyWithExecCommand(url: string): boolean {
    const textarea = document.createElement("textarea");
    textarea.value = url;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    } finally {
      document.body.removeChild(textarea);
    }
    return copied;
  }

  async function copyLink(url: string) {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        showToast("Link copied to clipboard.");
        return;
      }
    } catch {
      // Fall through to the legacy fallback below.
    }

    if (copyWithExecCommand(url)) {
      showToast("Link copied to clipboard.");
    } else {
      showToast(`Couldn't copy automatically — here's the link: ${url}`);
    }
  }

  async function handleShare() {
    const url = window.location.href;

    if (typeof navigator.share === "function") {
      setPending(true);
      try {
        await navigator.share({ title, text: shareText, url });
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          // User closed the share sheet — not an error, nothing to do.
          return;
        }
        console.error("ShareListingButton: navigator.share failed", error);
        await copyLink(url);
      } finally {
        setPending(false);
      }
      return;
    }

    await copyLink(url);
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleShare}
      disabled={pending}
      className="gap-1.5"
    >
      <Share2 className="size-4" aria-hidden="true" />
      Share
    </Button>
  );
}
