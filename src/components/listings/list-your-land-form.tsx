"use client";

import { ImagePlus, MapPin, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

import { SubmitButton } from "@/components/auth/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { LocationPickerDialog } from "@/components/listings/location-picker-dialog";
import { TriStateField, type TriStateValue } from "@/components/listings/tri-state-field";
import {
  getDistrictsForState,
  INDIA_STATES,
  INDIA_UNION_TERRITORIES,
} from "@/lib/geography/india";
import {
  initialCreateListingActionState,
  type CreateListingActionState,
} from "@/lib/listings/action-state";
import { createListingAction, updateListingAction } from "@/lib/listings/actions";
import {
  DEAL_TYPE_LABEL,
  DOCUMENT_STATUS_LABEL,
  LAND_TYPE_LABEL,
  PRICE_UNIT_LABEL,
  TERRAIN_LABEL,
  WATER_SOURCE_LABEL,
} from "@/lib/listings/format";
import type {
  DealType,
  ListingImageRecord,
  ListingRecord,
  PriceUnit,
  UploadedListingImageInput,
} from "@/lib/listings/types";
import {
  DEAL_TYPES,
  isValidImageFile,
  LAND_TYPES,
  MAX_CROP_TYPE_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGES,
  MAX_STRUCTURES_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  MIN_DESCRIPTION_LENGTH,
  MIN_TITLE_LENGTH,
  PRICE_UNITS,
  TERRAINS,
  WATER_SOURCES,
} from "@/lib/listings/validation";
import {
  deleteListingImageObjectFromBrowser,
  uploadListingImageFromBrowser,
} from "@/lib/supabase/storage-client";
import { generateUUID } from "@/lib/uuid";
import { cn } from "@/lib/utils";

const RENT_LEASE_UNITS: PriceUnit[] = PRICE_UNITS.filter((unit) => unit !== "total");
const SALE_UNITS: PriceUnit[] = ["total", "per_acre"];

/**
 * Select-item sentinel for the optional water source / terrain / document
 * status fields' explicit "Not specified" option. Never reaches the server:
 * `handleCreateListing` below translates it back to an empty string before
 * building the submission, which `createListingAction` reads as `null`.
 * Deliberately distinct from the real `document_status` enum value
 * "not_specified" (see the migration) — this sentinel means "no selection
 * made", not that enum member.
 */
const UNSPECIFIED_SELECT_VALUE = "__unspecified__";

/** Plain text/JSON fields both create and edit submit identically — see `handleCreateListing`/`handleUpdateListing`. */
const BASIC_SUBMISSION_KEYS = [
  "title",
  "description",
  "dealType",
  "landType",
  "state",
  "district",
  "village",
  "locality",
  "acreage",
  "price",
  "priceUnit",
  "cropType",
  "electricityAvailable",
  "roadAccess",
  "hasStructures",
  "structuresNote",
  "latitude",
  "longitude",
];

/** Select fields using UNSPECIFIED_SELECT_VALUE as their sentinel — translated back to "" before submission. */
const SELECT_SENTINEL_KEYS = ["waterSource", "terrain", "documentStatus"];

/** `null`/`undefined` (not specified) → the tri-state wire value the form/server already agree on. */
function triStateFromBoolean(value: boolean | null | undefined): TriStateValue {
  if (value === true) return "true";
  if (value === false) return "false";
  return "";
}

/**
 * Owns the "List Another Property" reset: remounting `ListYourLandFormFields`
 * with a fresh `key` gives it a brand-new `useActionState` and local state,
 * which is simpler and safer than trying to manually clear every field
 * (including the file input) after a successful submission. In edit mode
 * (Phase 4B) that reset is simply never triggered — there's no "edit
 * another property" action — so this wrapper stays the same for both modes.
 */
export function ListYourLandForm({
  ownerId,
  mode = "create",
  listingId,
  initialListing,
  initialImages,
}: {
  ownerId: string;
  mode?: "create" | "edit";
  /** Required when `mode === "edit"` — the listing being edited. */
  listingId?: string;
  initialListing?: ListingRecord;
  initialImages?: ListingImageRecord[];
}) {
  const [formInstance, setFormInstance] = useState(0);
  return (
    <ListYourLandFormFields
      key={formInstance}
      ownerId={ownerId}
      mode={mode}
      listingId={listingId}
      initialListing={initialListing}
      initialImages={initialImages}
      onListAnother={() => setFormInstance((n) => n + 1)}
    />
  );
}

function ListYourLandFormFields({
  ownerId,
  mode,
  listingId,
  initialListing,
  initialImages,
  onListAnother,
}: {
  ownerId: string;
  mode: "create" | "edit";
  listingId?: string;
  initialListing?: ListingRecord;
  initialImages?: ListingImageRecord[];
  onListAnother: () => void;
}) {
  const isEdit = mode === "edit";
  // "uploading" / "creating" only exists to give SubmitButton a more
  // accurate pendingText than a single generic label across the whole
  // upload-then-create sequence below — useFormStatus()'s own `pending`
  // (which SubmitButton also reads) already spans this entire duration
  // correctly, since the form's action is this whole async function, not
  // just the final createListingAction call.
  const [uploadPhase, setUploadPhase] = useState<"idle" | "uploading" | "creating">("idle");

  // Edit mode only (Phase 4B) — the listing's images already in Storage/DB.
  // Declared here, ahead of handleCreateListing/handleUpdateListing below,
  // so both can close over them safely (a hook declared later in this
  // component is still in the temporal dead zone at the point those
  // functions are *defined*, even though they're only ever *called* well
  // after render — the linter flags the declaration order regardless).
  // `removedImageIds` is staged client-side only; nothing is actually
  // deleted until the form is submitted (see handleUpdateListing).
  const [existingImages, setExistingImages] = useState<ListingImageRecord[]>(initialImages ?? []);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);

  /**
   * The form's actual `action`. Not `createListingAction` itself — this
   * wrapper runs client-side first (uploading every selected photo
   * directly to Supabase Storage, bypassing the Server Action's request
   * body entirely — see storage-client.ts) and only then calls the real
   * Server Action with a rebuilt FormData containing plain text/JSON, no
   * `File` objects. Fixes the production "Body exceeded 1 MB limit" error:
   * previously every image's raw bytes had to fit inside the Server
   * Action's request body.
   */
  async function handleCreateListing(
    prevState: CreateListingActionState,
    formData: FormData,
  ): Promise<CreateListingActionState> {
    const imageFiles = formData
      .getAll("images")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (imageFiles.length > MAX_IMAGES) {
      return { status: "error", message: `You can upload up to ${MAX_IMAGES} photos.` };
    }

    // Minted here, not by the database: each image's Storage path needs a
    // listing id before the listing row exists. The Server Action inserts
    // the row with this exact id (see createListingAction) so the two
    // stay consistent. Uses generateUUID() (see src/lib/uuid.ts), not
    // crypto.randomUUID() directly, since that throws on a non-secure-context
    // origin like a LAN IP over plain HTTP (e.g. testing from a phone against
    // a local dev server).
    const listingId = generateUUID();
    const uploaded: UploadedListingImageInput[] = [];

    if (imageFiles.length > 0) {
      setUploadPhase("uploading");
      for (const [index, file] of imageFiles.entries()) {
        try {
          const result = await uploadListingImageFromBrowser(ownerId, listingId, index, file);
          uploaded.push({ path: result.path, url: result.publicUrl });
        } catch (error) {
          console.error("List Your Land: image upload failed", error);
          // Clean up whatever uploaded successfully earlier in *this*
          // attempt only — nothing from a previous listing or another
          // user is ever touched (each path is scoped to this listingId).
          await Promise.all(uploaded.map((image) => deleteListingImageObjectFromBrowser(image.path)));
          setUploadPhase("idle");
          return {
            status: "error",
            message: "One of your photos failed to upload. Please try again.",
          };
        }
      }
    }

    setUploadPhase("creating");
    const submission = new FormData();
    for (const key of BASIC_SUBMISSION_KEYS) {
      submission.set(key, String(formData.get(key) ?? ""));
    }
    // These three use UNSPECIFIED_SELECT_VALUE as their "Not specified"
    // item's value (Select needs a real, distinct value to display and
    // re-select that option) — translate it back to "" here so the server
    // sees the same "empty means not specified" shape as every other
    // optional field, never the literal sentinel string.
    for (const key of SELECT_SENTINEL_KEYS) {
      const raw = String(formData.get(key) ?? "");
      submission.set(key, raw === UNSPECIFIED_SELECT_VALUE ? "" : raw);
    }
    submission.set("listingId", listingId);
    submission.set("uploadedImages", JSON.stringify(uploaded));

    const result = await createListingAction(prevState, submission);
    setUploadPhase("idle");
    return result;
  }

  /**
   * Edit mode's counterpart to `handleCreateListing` above — same
   * upload-then-submit shape, but against the listing's real, existing id
   * (never a freshly generated one) and with two extra concerns create
   * never had: how many photos already exist, and which of those the owner
   * removed this session. `existingImages`/`removedImageIds` (declared
   * below, in the Photos section) are read here as closures — safe despite
   * being declared later in this component, since this function is only
   * ever *called* on submit, well after every hook above has initialized.
   */
  async function handleUpdateListing(
    prevState: CreateListingActionState,
    formData: FormData,
  ): Promise<CreateListingActionState> {
    const imageFiles = formData
      .getAll("images")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (existingImages.length - removedImageIds.length + imageFiles.length > MAX_IMAGES) {
      return { status: "error", message: `You can upload up to ${MAX_IMAGES} photos.` };
    }

    const uploaded: UploadedListingImageInput[] = [];
    if (imageFiles.length > 0) {
      setUploadPhase("uploading");
      for (const [index, file] of imageFiles.entries()) {
        try {
          const result = await uploadListingImageFromBrowser(
            ownerId,
            listingId as string,
            existingImages.length + index,
            file,
          );
          uploaded.push({ path: result.path, url: result.publicUrl });
        } catch (error) {
          console.error("Edit Listing: image upload failed", error);
          await Promise.all(uploaded.map((image) => deleteListingImageObjectFromBrowser(image.path)));
          setUploadPhase("idle");
          return {
            status: "error",
            message: "One of your photos failed to upload. Please try again.",
          };
        }
      }
    }

    setUploadPhase("creating");
    const submission = new FormData();
    for (const key of BASIC_SUBMISSION_KEYS) {
      submission.set(key, String(formData.get(key) ?? ""));
    }
    for (const key of SELECT_SENTINEL_KEYS) {
      const raw = String(formData.get(key) ?? "");
      submission.set(key, raw === UNSPECIFIED_SELECT_VALUE ? "" : raw);
    }
    submission.set("listingId", listingId as string);
    submission.set("uploadedImages", JSON.stringify(uploaded));
    submission.set("removedImageIds", JSON.stringify(removedImageIds));

    const result = await updateListingAction(prevState, submission);
    setUploadPhase("idle");
    return result;
  }

  const [state, formAction] = useActionState<CreateListingActionState, FormData>(
    isEdit ? handleUpdateListing : handleCreateListing,
    initialCreateListingActionState,
  );

  // A rejected submission returns to this same long, multi-card form with
  // the error Alert rendered at the very top — invisible if the seller
  // submitted from the Save Changes button at the bottom and the page
  // doesn't move. Without this, "Saving…" simply reverts to "Save Changes"
  // with no visible explanation, which is indistinguishable from nothing
  // having happened at all. Scrolls only on an actual error, never on
  // mount/success (the success card replaces this form entirely).
  const errorAlertRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status === "error") {
      errorAlertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [state]);

  const [dealType, setDealType] = useState<DealType>(initialListing?.dealType ?? "sale");
  const [priceUnit, setPriceUnit] = useState<PriceUnit>(initialListing?.priceUnit ?? "total");

  const [electricityAvailable, setElectricityAvailable] = useState<TriStateValue>(
    triStateFromBoolean(initialListing?.electricityAvailable),
  );
  const [roadAccess, setRoadAccess] = useState<TriStateValue>(
    triStateFromBoolean(initialListing?.roadAccess),
  );
  const [hasStructures, setHasStructures] = useState<TriStateValue>(
    triStateFromBoolean(initialListing?.hasStructures),
  );

  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(
    initialListing?.latitude != null && initialListing?.longitude != null
      ? { lat: initialListing.latitude, lng: initialListing.longitude }
      : null,
  );
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);

  // Canonical state/district (Phase 3H-B) — replaces free-text Inputs that
  // previously let anything through (see src/lib/geography/india.ts for
  // why: real submitted values included "Karanataka", "Andrapradesh",
  // "sdfsdf"). District options are entirely derived from the selected
  // state, so switching state always clears a now-possibly-invalid district
  // rather than leaving a stale one selected.
  const [selectedState, setSelectedState] = useState(initialListing?.state ?? "");
  const [selectedDistrict, setSelectedDistrict] = useState(initialListing?.district ?? "");
  const districtOptions = getDistrictsForState(selectedState);

  function handleStateChange(next: string | null) {
    if (!next) return;
    setSelectedState(next);
    // Only actually resets the district when it no longer belongs to the
    // newly selected state (Phase 4B — Edit Listing's explicit requirement).
    // In create mode this is always a reset in practice, since the district
    // starts empty and an empty string never appears in a real district
    // list — identical behavior to before this batch.
    setSelectedDistrict((current) => (getDistrictsForState(next).includes(current) ? current : ""));
  }

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<File[]>([]);
  const [imageNotice, setImageNotice] = useState<string | null>(null);

  const totalImageCount = existingImages.length + images.length;

  function handleRemoveExistingImage(imageId: string) {
    setExistingImages((prev) => prev.filter((image) => image.id !== imageId));
    setRemovedImageIds((prev) => [...prev, imageId]);
  }

  const imageItems = useMemo(
    () => images.map((file) => ({ file, previewUrl: URL.createObjectURL(file) })),
    [images],
  );
  useEffect(() => {
    return () => {
      imageItems.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [imageItems]);

  function syncFileInput(files: File[]) {
    const input = fileInputRef.current;
    if (!input) return;
    const dataTransfer = new DataTransfer();
    files.forEach((file) => dataTransfer.items.add(file));
    input.files = dataTransfer.files;
  }

  function handleFilesSelected(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    if (selected.length === 0) return;

    const accepted: File[] = [];
    let sawInvalid = false;
    for (const file of selected) {
      if (isValidImageFile(file)) {
        accepted.push(file);
      } else {
        sawInvalid = true;
      }
    }

    const combined = [...images, ...accepted];
    const roomRemaining = Math.max(0, MAX_IMAGES - existingImages.length);
    const overflow = combined.length > roomRemaining;
    const next = combined.slice(0, roomRemaining);

    setImages(next);
    syncFileInput(next);
    setImageNotice(
      sawInvalid
        ? `Some files were skipped — photos must be JPEG, PNG, or WEBP and under ${MAX_IMAGE_SIZE_BYTES / (1024 * 1024)}MB.`
        : overflow
          ? `Only the first ${MAX_IMAGES} photos were kept.`
          : null,
    );
  }

  function handleRemoveImage(indexToRemove: number) {
    const next = images.filter((_, index) => index !== indexToRemove);
    setImages(next);
    syncFileInput(next);
    setImageNotice(null);
  }

  function handleDealTypeChange(next: DealType | null) {
    if (!next) return;
    setDealType(next);
    if (next === "sale") {
      setPriceUnit("total");
    } else if (priceUnit === "total") {
      setPriceUnit("per_year");
    }
  }

  if (state.status === "success" || state.status === "partial") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <div
            className={cn(
              "flex size-12 items-center justify-center rounded-full",
              state.status === "success"
                ? "bg-primary/10 text-primary"
                : "bg-accent/20 text-accent-foreground",
            )}
          >
            <ImagePlus className="size-6" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold text-foreground">
              {isEdit
                ? "Changes saved"
                : state.status === "success"
                  ? "Listing created"
                  : "Listing created — check your photos"}
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground">{state.message}</p>
          </div>
          <div className="mt-2 flex w-full max-w-sm flex-col gap-2 sm:flex-row">
            <Link
              href={`/listings/view/${state.listingId}`}
              className={cn(buttonVariants({ variant: "default" }), "flex-1")}
            >
              View Listing
            </Link>
            {isEdit ? (
              <Link
                href="/my-listings"
                className={cn(buttonVariants({ variant: "outline" }), "flex-1")}
              >
                Back to My Listings
              </Link>
            ) : (
              <Button type="button" variant="outline" className="flex-1" onClick={onListAnother}>
                List Another Property
              </Button>
            )}
          </div>
          <Link href="/" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
            Back to Marketplace
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-6">
      {state.status === "error" && (
        <Alert variant="destructive" ref={errorAlertRef}>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="flex flex-col gap-5">
          <h2 className="font-semibold text-foreground">Deal &amp; land type</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-dealType">Deal type</Label>
              <Select name="dealType" value={dealType} onValueChange={handleDealTypeChange}>
                <SelectTrigger id="listing-dealType" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEAL_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {DEAL_TYPE_LABEL[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-landType">Land type</Label>
              <Select name="landType" defaultValue={initialListing?.landType ?? "agricultural"}>
                <SelectTrigger id="listing-landType" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LAND_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {LAND_TYPE_LABEL[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-5">
          <h2 className="font-semibold text-foreground">Listing title</h2>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="listing-title">Title</Label>
            <Input
              id="listing-title"
              name="title"
              required
              minLength={MIN_TITLE_LENGTH}
              maxLength={MAX_TITLE_LENGTH}
              placeholder="12 Acre Coffee & Pepper Plantation"
              defaultValue={initialListing?.title}
            />
            <p className="text-xs text-muted-foreground">
              Mention size and standout features — this is what buyers see first.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-5">
          <h2 className="font-semibold text-foreground">Location</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-state">State</Label>
              <Select name="state" value={selectedState} onValueChange={handleStateChange}>
                <SelectTrigger id="listing-state" className="w-full">
                  <SelectValue placeholder="Select a state" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>States</SelectLabel>
                    {INDIA_STATES.map((stateName) => (
                      <SelectItem key={stateName} value={stateName}>
                        {stateName}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectLabel>Union Territories</SelectLabel>
                    {INDIA_UNION_TERRITORIES.map((stateName) => (
                      <SelectItem key={stateName} value={stateName}>
                        {stateName}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-district">District</Label>
              <Select
                key={selectedState}
                name="district"
                value={selectedDistrict}
                onValueChange={(next) => next && setSelectedDistrict(next)}
                disabled={!selectedState}
              >
                <SelectTrigger id="listing-district" className="w-full">
                  <SelectValue
                    placeholder={selectedState ? "Select a district" : "Select a state first"}
                  />
                </SelectTrigger>
                <SelectContent>
                  {districtOptions.map((district) => (
                    <SelectItem key={district} value={district}>
                      {district}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-village">Village (optional)</Label>
              <Input
                id="listing-village"
                name="village"
                placeholder="Mudigere"
                defaultValue={initialListing?.village ?? undefined}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-locality">Locality (optional)</Label>
              <Input
                id="listing-locality"
                name="locality"
                placeholder="Near NH-73"
                defaultValue={initialListing?.locality ?? undefined}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Property Location (optional)</Label>
            <p className="text-xs text-muted-foreground">
              Select the exact location of the property on the map. This is separate from the
              address fields above and helps buyers find it.
            </p>
            {selectedLocation ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2.5">
                <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                  <MapPin className="size-4 text-primary" aria-hidden="true" />
                  Property location selected
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setLocationPickerOpen(true)}
                >
                  Change location
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => setLocationPickerOpen(true)}
                className="w-full gap-1.5 sm:w-fit"
              >
                <MapPin className="size-4" aria-hidden="true" />
                Select location on map
              </Button>
            )}
            <input type="hidden" name="latitude" value={selectedLocation?.lat ?? ""} />
            <input type="hidden" name="longitude" value={selectedLocation?.lng ?? ""} />
          </div>
        </CardContent>
      </Card>

      <LocationPickerDialog
        open={locationPickerOpen}
        onOpenChange={setLocationPickerOpen}
        initialLatitude={selectedLocation?.lat ?? null}
        initialLongitude={selectedLocation?.lng ?? null}
        onConfirm={(lat, lng) => setSelectedLocation({ lat, lng })}
      />

      <Card>
        <CardContent className="flex flex-col gap-5">
          <h2 className="font-semibold text-foreground">Land &amp; agricultural details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-cropType">Crop / Plantation (optional)</Label>
              <Input
                id="listing-cropType"
                name="cropType"
                maxLength={MAX_CROP_TYPE_LENGTH}
                placeholder="e.g. Coffee, Arecanut, Coconut"
                defaultValue={initialListing?.cropType ?? undefined}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-waterSource">Water Source</Label>
              <Select
                name="waterSource"
                defaultValue={initialListing?.waterSource ?? UNSPECIFIED_SELECT_VALUE}
              >
                <SelectTrigger id="listing-waterSource" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNSPECIFIED_SELECT_VALUE}>Not specified</SelectItem>
                  {WATER_SOURCES.map((source) => (
                    <SelectItem key={source} value={source}>
                      {WATER_SOURCE_LABEL[source]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <TriStateField
              legend="Electricity available?"
              name="electricityAvailable"
              value={electricityAvailable}
              onValueChange={setElectricityAvailable}
            />
            <TriStateField
              legend="Road access?"
              name="roadAccess"
              value={roadAccess}
              onValueChange={setRoadAccess}
            />

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-terrain">Terrain</Label>
              <Select name="terrain" defaultValue={initialListing?.terrain ?? UNSPECIFIED_SELECT_VALUE}>
                <SelectTrigger id="listing-terrain" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNSPECIFIED_SELECT_VALUE}>Not specified</SelectItem>
                  {TERRAINS.map((terrain) => (
                    <SelectItem key={terrain} value={terrain}>
                      {TERRAIN_LABEL[terrain]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <TriStateField
              legend="Existing structures?"
              name="hasStructures"
              value={hasStructures}
              onValueChange={setHasStructures}
            />

            {hasStructures === "true" && (
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="listing-structuresNote">Structures details (optional)</Label>
                <Textarea
                  id="listing-structuresNote"
                  name="structuresNote"
                  maxLength={MAX_STRUCTURES_NOTE_LENGTH}
                  rows={2}
                  placeholder="Farmhouse, storage shed and workers' quarters"
                  defaultValue={initialListing?.structuresNote ?? undefined}
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="listing-documentStatus">Land documents</Label>
              <Select
                name="documentStatus"
                defaultValue={
                  initialListing?.documentStatus && initialListing.documentStatus !== "not_specified"
                    ? initialListing.documentStatus
                    : UNSPECIFIED_SELECT_VALUE
                }
              >
                <SelectTrigger id="listing-documentStatus" className="w-full sm:w-1/2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNSPECIFIED_SELECT_VALUE}>Not specified</SelectItem>
                  <SelectItem value="patta_rtc">{DOCUMENT_STATUS_LABEL.patta_rtc}</SelectItem>
                  <SelectItem value="sale_deed">{DOCUMENT_STATUS_LABEL.sale_deed}</SelectItem>
                  <SelectItem value="other">{DOCUMENT_STATUS_LABEL.other}</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Seller-declared information. AgriLand does not verify land documents.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-5">
          <h2 className="font-semibold text-foreground">Size &amp; price</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-acreage">Land size (acres)</Label>
              <Input
                id="listing-acreage"
                name="acreage"
                type="number"
                inputMode="decimal"
                min={0.01}
                step={0.01}
                required
                placeholder="12"
                defaultValue={initialListing?.acreage ?? undefined}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-price">
                {dealType === "sale" ? "Total price (₹)" : "Price (₹)"}
              </Label>
              <div className="flex gap-2">
                <Input
                  id="listing-price"
                  name="price"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  step="any"
                  required
                  placeholder="9500000"
                  defaultValue={initialListing?.price ?? undefined}
                />
                <Select
                  name="priceUnit"
                  value={priceUnit}
                  onValueChange={(value) => {
                    if (value) setPriceUnit(value);
                  }}
                >
                  <SelectTrigger className="w-36 shrink-0" aria-label="Price unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(dealType === "sale" ? SALE_UNITS : RENT_LEASE_UNITS).map((unit) => (
                      <SelectItem key={unit} value={unit}>
                        {PRICE_UNIT_LABEL[unit]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-5">
          <h2 className="font-semibold text-foreground">Description</h2>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="listing-description">Describe the land</Label>
            <Textarea
              id="listing-description"
              name="description"
              required
              minLength={MIN_DESCRIPTION_LENGTH}
              maxLength={MAX_DESCRIPTION_LENGTH}
              rows={5}
              placeholder="Soil type, water source, road access, current crop, nearby landmarks…"
              defaultValue={initialListing?.description}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-5">
          <div>
            <h2 className="font-semibold text-foreground">Photos</h2>
            <p className="text-sm text-muted-foreground">
              Up to {MAX_IMAGES} photos. The first photo is used as the cover image.
            </p>
          </div>

          <input
            ref={fileInputRef}
            id="listing-images"
            name="images"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFilesSelected}
            className="sr-only"
          />

          {imageNotice && (
            <Alert>
              <AlertDescription>{imageNotice}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {existingImages.map((image, index) => (
              <div
                key={image.id}
                className="group relative aspect-square overflow-hidden rounded-lg bg-muted ring-1 ring-border/80"
              >
                <Image
                  src={image.imageUrl}
                  alt={`Listing photo ${index + 1}`}
                  fill
                  sizes="150px"
                  className="object-cover"
                />
                {index === 0 && (
                  <span className="absolute top-1 left-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                    Cover
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveExistingImage(image.id)}
                  aria-label={`Remove photo ${index + 1}`}
                  className="absolute top-1 right-1 flex size-6 touch-manipulation items-center justify-center rounded-full bg-foreground/70 text-background outline-none transition-colors hover:bg-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}

            {imageItems.map((item, index) => (
              <div
                key={item.previewUrl}
                className="group relative aspect-square overflow-hidden rounded-lg bg-muted ring-1 ring-border/80"
              >
                <Image
                  src={item.previewUrl}
                  alt={`Selected photo ${index + 1}`}
                  fill
                  sizes="150px"
                  unoptimized
                  className="object-cover"
                />
                {existingImages.length === 0 && index === 0 && (
                  <span className="absolute top-1 left-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                    Cover
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveImage(index)}
                  aria-label={`Remove photo ${index + 1}`}
                  className="absolute top-1 right-1 flex size-6 touch-manipulation items-center justify-center rounded-full bg-foreground/70 text-background outline-none transition-colors hover:bg-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}

            {totalImageCount < MAX_IMAGES && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex aspect-square touch-manipulation flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border text-muted-foreground outline-none transition-colors hover:border-primary/50 hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <ImagePlus className="size-5" aria-hidden="true" />
                <span className="text-xs font-medium">Add Photos</span>
              </button>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            {totalImageCount} of {MAX_IMAGES} photos. JPEG, PNG, or WEBP, up to{" "}
            {MAX_IMAGE_SIZE_BYTES / (1024 * 1024)}MB each.
          </p>
        </CardContent>
      </Card>

      <SubmitButton
        size="lg"
        className="w-full gap-2"
        pendingText={
          uploadPhase === "uploading" ? "Uploading photos…" : isEdit ? "Saving…" : "Publishing…"
        }
      >
        {isEdit ? "Save Changes" : "Publish Listing"}
      </SubmitButton>
    </form>
  );
}
