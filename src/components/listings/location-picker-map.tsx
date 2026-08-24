"use client";

import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { LocateFixed } from "lucide-react";
import { useMemo, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

import { Button } from "@/components/ui/button";

/** Viewport-only starting point — never a saved property location (see below). */
const DEFAULT_CENTER: [number, number] = [20.5937, 78.9629];
const DEFAULT_ZOOM = 5;
const SELECTED_ZOOM = 15;

/** Matches the `numeric(9, 6)` precision of `listings.latitude`/`longitude`. */
function round6(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

/**
 * A plain colored teardrop, not an image asset — sidesteps the well-known
 * Leaflet/bundler broken-default-marker-icon problem entirely, and lets the
 * pin use the theme's real `--color-primary` token (light/dark both), not a
 * hardcoded hex.
 */
function createPinIcon() {
  return L.divIcon({
    className: "",
    html:
      '<span style="display:block;width:26px;height:26px;border-radius:50% 50% 50% 0;background:var(--color-primary);transform:rotate(-45deg);border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,.35)"></span>',
    iconSize: [26, 26],
    iconAnchor: [13, 26],
  });
}

function ClickToSelect({ onSelect }: { onSelect: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      onSelect(round6(event.latlng.lat), round6(event.latlng.lng));
    },
  });
  return null;
}

/**
 * "Use my current location" — deliberately a control *inside* the map, not
 * a page-load effect: `getCurrentPosition` (and the permission prompt it
 * triggers) only ever runs from this button's own click handler, never
 * automatically. A successful read pans the map there and lifts the point
 * up via `onSelect` — same as a manual tap — but the caller (the dialog)
 * still requires an explicit "Confirm location" press before it's kept.
 */
function CurrentLocationControl({ onSelect }: { onSelect: (lat: number, lng: number) => void }) {
  const map = useMap();
  const [status, setStatus] = useState<"idle" | "locating" | "error">("idle");

  function handleClick() {
    if (!navigator.geolocation) {
      setStatus("error");
      return;
    }
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (result) => {
        const lat = round6(result.coords.latitude);
        const lng = round6(result.coords.longitude);
        map.setView([lat, lng], SELECTED_ZOOM);
        onSelect(lat, lng);
        setStatus("idle");
      },
      () => {
        setStatus("error");
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <div className="absolute top-3 right-3 z-[1000] flex flex-col items-end gap-1.5">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={handleClick}
        disabled={status === "locating"}
        className="gap-1.5 shadow-md"
      >
        <LocateFixed className="size-3.5" aria-hidden="true" />
        {status === "locating" ? "Locating…" : "Use my current location"}
      </Button>
      {status === "error" && (
        <p className="max-w-48 rounded-md bg-background/95 px-2 py-1 text-right text-xs text-destructive shadow-sm">
          Couldn&apos;t get your location. Tap the map to select it manually.
        </p>
      )}
    </div>
  );
}

/**
 * The actual Leaflet map — always loaded via `next/dynamic(..., { ssr: false })`
 * from `LocationPickerDialog`, never imported directly: Leaflet touches
 * `window`/`document` at module load time, which breaks SSR, and this keeps
 * the ~40KB library out of the initial List Your Land bundle entirely until
 * the picker is actually opened. Tiles are OpenStreetMap's free public
 * tile server — no API key, no paid service (see the batch report for why).
 */
export function LocationPickerMap({
  position,
  onSelect,
}: {
  position: { lat: number; lng: number } | null;
  onSelect: (lat: number, lng: number) => void;
}) {
  const pinIcon = useMemo(() => createPinIcon(), []);
  const center: [number, number] = position ? [position.lat, position.lng] : DEFAULT_CENTER;
  const zoom = position ? SELECTED_ZOOM : DEFAULT_ZOOM;

  return (
    <MapContainer center={center} zoom={zoom} scrollWheelZoom className="size-full">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickToSelect onSelect={onSelect} />
      <CurrentLocationControl onSelect={onSelect} />
      {position && <Marker position={[position.lat, position.lng]} icon={pinIcon} />}
    </MapContainer>
  );
}
