"use client";

import { MapPin } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const LocationPickerMap = dynamic(
  () => import("@/components/listings/location-picker-map").then((mod) => mod.LocationPickerMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex size-full items-center justify-center text-sm text-muted-foreground">
        Loading map…
      </div>
    ),
  },
);

/**
 * Owns the actual picker UI, and only ever exists while the dialog is open
 * (see `LocationPickerDialog` below) — so its `pending` state's initializer
 * re-runs fresh on every open, always starting from whatever the form
 * already has saved. That's what makes a Cancel a true no-op: `pending` is
 * local to this mount and is simply discarded when it unmounts, never
 * written back to the form unless "Confirm location" ran first.
 */
function LocationPickerDialogBody({
  initialLatitude,
  initialLongitude,
  title,
  description,
  onConfirm,
  onCancel,
}: {
  initialLatitude: number | null;
  initialLongitude: number | null;
  title: string;
  description: string;
  onConfirm: (latitude: number, longitude: number) => void;
  onCancel: () => void;
}) {
  const [pending, setPending] = useState<{ lat: number; lng: number } | null>(
    initialLatitude !== null && initialLongitude !== null
      ? { lat: initialLatitude, lng: initialLongitude }
      : null,
  );

  function handleConfirm() {
    if (!pending) return;
    onConfirm(pending.lat, pending.lng);
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {pending ? "Pin placed — press Confirm location to save it." : "No location selected yet."}
      </p>

      <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-border">
        <LocationPickerMap position={pending} onSelect={(lat, lng) => setPending({ lat, lng })} />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1 sm:flex-none">
          Cancel
        </Button>
        <Button
          type="button"
          onClick={handleConfirm}
          disabled={!pending}
          className="flex-1 gap-1.5 sm:flex-none"
        >
          <MapPin className="size-4" aria-hidden="true" />
          Confirm location
        </Button>
      </DialogFooter>
    </>
  );
}

/**
 * The map picker for "List Your Land" (Phase 3F-B), reused as-is by "List
 * Your Product" (Agri Products & Prices, Step 3) via the optional
 * `title`/`description` props below — both default to the exact original
 * land-listing copy, so this is a non-breaking addition: every existing
 * caller that doesn't pass them keeps behaving exactly as before.
 */
export function LocationPickerDialog({
  open,
  onOpenChange,
  initialLatitude,
  initialLongitude,
  title = "Select property location",
  description = "Tap the map to place a pin at the property, or use your current location. Nothing is saved until you confirm.",
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialLatitude: number | null;
  initialLongitude: number | null;
  title?: string;
  description?: string;
  onConfirm: (latitude: number, longitude: number) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[85vh] max-h-[640px] max-w-2xl flex-col gap-3 sm:h-[75vh]">
        {open && (
          <LocationPickerDialogBody
            initialLatitude={initialLatitude}
            initialLongitude={initialLongitude}
            title={title}
            description={description}
            onConfirm={(latitude, longitude) => {
              onConfirm(latitude, longitude);
              onOpenChange(false);
            }}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
