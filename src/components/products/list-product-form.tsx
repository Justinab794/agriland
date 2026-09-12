"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import {
  CalendarClock,
  ChevronRight,
  ImagePlus,
  IndianRupee,
  MapPin,
  MapPinned,
  Package,
  PackageCheck,
  PackagePlus,
  PackageX,
  Tag,
  X,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";

import { SubmitButton } from "@/components/auth/submit-button";
import { LocationPickerDialog } from "@/components/listings/location-picker-dialog";
import { TriStateField, type TriStateValue } from "@/components/listings/tri-state-field";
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
import {
  getDistrictsForState,
  INDIA_STATES,
  INDIA_UNION_TERRITORIES,
} from "@/lib/geography/india";
import { isValidImageFile, MAX_IMAGE_SIZE_BYTES } from "@/lib/listings/validation";
import {
  initialCreateProductActionState,
  type CreateProductActionState,
} from "@/lib/products/action-state";
import { createProductAction } from "@/lib/products/actions";
import type { ProductAvailability, ProductCategory, ProductPriceUnit } from "@/lib/products/types";
import {
  MAX_BRAND_LENGTH,
  MAX_PRODUCT_IMAGES,
  MAX_TITLE_LENGTH,
  MAX_UNIT_LABEL_LENGTH,
  MIN_DESCRIPTION_LENGTH,
  MIN_TITLE_LENGTH,
  PRODUCT_AVAILABILITIES,
  PRODUCT_PRICE_UNITS,
} from "@/lib/products/validation";
import {
  deleteProductImageObjectFromBrowser,
  uploadProductImageFromBrowser,
} from "@/lib/supabase/storage-client";
import { generateUUID } from "@/lib/uuid";
import { cn } from "@/lib/utils";

/** Plain text/JSON fields submitted as-is — mirrors `BASIC_SUBMISSION_KEYS` in `list-your-land-form.tsx`. */
const BASIC_SUBMISSION_KEYS = [
  "categoryId",
  "title",
  "description",
  "brand",
  "isOrganic",
  "price",
  "priceUnit",
  "unitLabel",
  "quantityAvailable",
  "state",
  "district",
  "village",
  "locality",
  "availability",
  "latitude",
  "longitude",
];

const PRODUCT_PRICE_UNIT_LABEL: Record<ProductPriceUnit, string> = {
  per_unit: "Per unit",
  per_kg: "Per kg",
  per_quintal: "Per quintal",
  per_litre: "Per litre",
  total: "Total",
};

const AVAILABILITY_LABEL: Record<ProductAvailability, string> = {
  in_stock: "In stock",
  out_of_stock: "Out of stock",
  made_to_order: "Made to order",
  seasonal: "Seasonal",
};

const AVAILABILITY_ICON: Record<ProductAvailability, LucideIcon> = {
  in_stock: PackageCheck,
  out_of_stock: PackageX,
  made_to_order: PackagePlus,
  seasonal: CalendarClock,
};

function FormSectionHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-0.5 pt-1">
        <h2 className="font-heading text-base font-semibold text-foreground sm:text-lg">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
    </div>
  );
}

/**
 * "List Your Product" (Agri Products & Prices, Step 3) — mirrors
 * `ListYourLandForm`'s structure/upload flow closely (see that file's own
 * doc comments for the "why" behind the client-side-upload-then-submit
 * pattern, the `formInstance` remount-on-success reset, etc.), condensed to
 * fewer sections per this step's "keep the form practical, not overly long"
 * requirement. Create-only for now — no edit mode, unlike listings.
 */
export function ListProductForm({
  vendorId,
  categories,
}: {
  vendorId: string;
  categories: ProductCategory[];
}) {
  const [formInstance, setFormInstance] = useState(0);
  return (
    <ListProductFormFields
      key={formInstance}
      vendorId={vendorId}
      categories={categories}
      onListAnother={() => setFormInstance((n) => n + 1)}
    />
  );
}

function ListProductFormFields({
  vendorId,
  categories,
  onListAnother,
}: {
  vendorId: string;
  categories: ProductCategory[];
  onListAnother: () => void;
}) {
  const [uploadPhase, setUploadPhase] = useState<"idle" | "uploading" | "creating">("idle");

  /**
   * The form's actual `action` — uploads every selected photo directly to
   * Supabase Storage first (bypassing the Server Action's request body
   * entirely, same fix as `list-your-land-form.tsx`'s own handler), then
   * calls the real Server Action with a rebuilt FormData containing plain
   * text/JSON, never a `File`.
   */
  async function handleCreateProduct(
    prevState: CreateProductActionState,
    formData: FormData,
  ): Promise<CreateProductActionState> {
    const imageFiles = formData
      .getAll("images")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (imageFiles.length > MAX_PRODUCT_IMAGES) {
      return { status: "error", message: `You can upload up to ${MAX_PRODUCT_IMAGES} photos.` };
    }

    // Minted here, not by the database — same reasoning as listingId in
    // list-your-land-form.tsx: each image's Storage path needs a product id
    // before the row exists, and generateUUID() (not crypto.randomUUID()
    // directly) works even on a plain-HTTP LAN origin.
    const productId = generateUUID();
    const uploaded: { path: string; url: string }[] = [];

    if (imageFiles.length > 0) {
      setUploadPhase("uploading");
      for (const [index, file] of imageFiles.entries()) {
        try {
          const result = await uploadProductImageFromBrowser(vendorId, productId, index, file);
          uploaded.push({ path: result.path, url: result.publicUrl });
        } catch (error) {
          console.error("List Your Product: image upload failed", error);
          await Promise.all(uploaded.map((image) => deleteProductImageObjectFromBrowser(image.path)));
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
    submission.set("productId", productId);
    submission.set("uploadedImages", JSON.stringify(uploaded));

    const result = await createProductAction(prevState, submission);
    setUploadPhase("idle");
    return result;
  }

  const [state, formAction] = useActionState<CreateProductActionState, FormData>(
    handleCreateProduct,
    initialCreateProductActionState,
  );

  const errorAlertRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status === "error") {
      errorAlertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [state]);

  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [priceUnit, setPriceUnit] = useState<ProductPriceUnit>("per_unit");
  const [availability, setAvailability] = useState<ProductAvailability>("in_stock");
  const [isOrganic, setIsOrganic] = useState<TriStateValue>("");
  const [titleLength, setTitleLength] = useState(0);

  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);

  const [selectedState, setSelectedState] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const districtOptions = getDistrictsForState(selectedState);

  function handleStateChange(next: string | null) {
    if (!next) return;
    setSelectedState(next);
    setSelectedDistrict((current) => (getDistrictsForState(next).includes(current) ? current : ""));
  }

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<File[]>([]);
  const [imageNotice, setImageNotice] = useState<string | null>(null);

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
    const overflow = combined.length > MAX_PRODUCT_IMAGES;
    const next = combined.slice(0, MAX_PRODUCT_IMAGES);

    setImages(next);
    syncFileInput(next);
    setImageNotice(
      sawInvalid
        ? `Some files were skipped — photos must be JPEG, PNG, or WEBP and under ${MAX_IMAGE_SIZE_BYTES / (1024 * 1024)}MB.`
        : overflow
          ? `Only the first ${MAX_PRODUCT_IMAGES} photos were kept.`
          : null,
    );
  }

  function handleRemoveImage(indexToRemove: number) {
    const next = images.filter((_, index) => index !== indexToRemove);
    setImages(next);
    syncFileInput(next);
    setImageNotice(null);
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
            <Package className="size-6" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold text-foreground">
              {state.status === "success" ? "Product listed" : "Product listed — check your photos"}
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground">{state.message}</p>
          </div>
          <div className="mt-2 flex w-full max-w-sm flex-col gap-2 sm:flex-row">
            <Button type="button" className="flex-1" onClick={onListAnother}>
              List Another Product
            </Button>
            <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "flex-1")}>
              Back to Home
            </Link>
          </div>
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

      <Card className="animate-in fade-in slide-in-from-bottom-2 duration-500">
        <CardContent className="flex flex-col gap-5">
          <FormSectionHeader
            icon={Tag}
            title="Product Details"
            description="What are you selling?"
          />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="product-category">Category</Label>
            <Select name="categoryId" value={categoryId} onValueChange={(next) => next && setCategoryId(next)}>
              <SelectTrigger id="product-category" className="w-full">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="product-title">Product name</Label>
              <span
                className={cn(
                  "text-xs tabular-nums",
                  titleLength > MAX_TITLE_LENGTH * 0.9 ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {titleLength}/{MAX_TITLE_LENGTH}
              </span>
            </div>
            <Input
              id="product-title"
              name="title"
              required
              minLength={MIN_TITLE_LENGTH}
              maxLength={MAX_TITLE_LENGTH}
              placeholder="Hybrid Paddy Seeds (BPT-5204)"
              onChange={(event) => setTitleLength(event.target.value.length)}
              className="h-11 text-base"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="product-brand" className="flex items-center gap-1.5">
                Brand
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Optional
                </span>
              </Label>
              <Input
                id="product-brand"
                name="brand"
                maxLength={MAX_BRAND_LENGTH}
                placeholder="e.g. IFFCO, Bayer"
              />
            </div>
            <TriStateField
              legend="Organic?"
              name="isOrganic"
              value={isOrganic}
              onValueChange={setIsOrganic}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="product-description">Description</Label>
            <Textarea
              id="product-description"
              name="description"
              required
              minLength={MIN_DESCRIPTION_LENGTH}
              maxLength={4000}
              rows={4}
              placeholder="Variety, usage, dosage, pack contents, shelf life…"
            />
          </div>
        </CardContent>
      </Card>

      <Card
        className="animate-in fade-in slide-in-from-bottom-2 duration-500"
        style={{ animationDelay: "75ms" }}
      >
        <CardContent className="flex flex-col gap-5">
          <FormSectionHeader
            icon={IndianRupee}
            title="Price & Availability"
            description="How is it priced and sold?"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="product-price">Price (₹)</Label>
              <div className="flex gap-2">
                <Input
                  id="product-price"
                  name="price"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  step="any"
                  required
                  placeholder="450"
                />
                <Select
                  name="priceUnit"
                  value={priceUnit}
                  onValueChange={(value) => value && setPriceUnit(value as ProductPriceUnit)}
                >
                  <SelectTrigger className="w-32 shrink-0" aria-label="Price unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRODUCT_PRICE_UNITS.map((unit) => (
                      <SelectItem key={unit} value={unit}>
                        {PRODUCT_PRICE_UNIT_LABEL[unit]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="product-unitLabel" className="flex items-center gap-1.5">
                Unit label
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Optional
                </span>
              </Label>
              <Input
                id="product-unitLabel"
                name="unitLabel"
                maxLength={MAX_UNIT_LABEL_LENGTH}
                placeholder="e.g. 50kg bag, 5L can"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="product-quantityAvailable" className="flex items-center gap-1.5">
              Quantity available
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                Optional
              </span>
            </Label>
            <Input
              id="product-quantityAvailable"
              name="quantityAvailable"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              placeholder="e.g. 200"
              className="sm:w-1/2"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label id="product-availability-label">Availability</Label>
            <RadioGroup
              aria-labelledby="product-availability-label"
              name="availability"
              value={availability}
              onValueChange={(next) => next && setAvailability(next as ProductAvailability)}
              className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {PRODUCT_AVAILABILITIES.map((option) => {
                const Icon = AVAILABILITY_ICON[option];
                return (
                  <Radio.Root
                    key={option}
                    value={option}
                    className={cn(
                      "flex touch-manipulation flex-col items-center justify-center gap-1 rounded-lg border-2 border-border bg-card px-1.5 py-2 text-center text-muted-foreground outline-none transition-all duration-200 select-none",
                      "hover:border-primary/40 hover:text-foreground",
                      "focus-visible:ring-3 focus-visible:ring-ring/50",
                      "data-checked:border-primary data-checked:bg-primary/8 data-checked:text-primary",
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    <span className="text-[11px] leading-tight font-medium">
                      {AVAILABILITY_LABEL[option]}
                    </span>
                  </Radio.Root>
                );
              })}
            </RadioGroup>
          </div>
        </CardContent>
      </Card>

      <Card
        className="animate-in fade-in slide-in-from-bottom-2 duration-500"
        style={{ animationDelay: "150ms" }}
      >
        <CardContent className="flex flex-col gap-5">
          <FormSectionHeader
            icon={MapPinned}
            title="Location"
            description="Where can buyers find or collect this?"
          />

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-2">
              <div className="flex flex-col gap-1.5 sm:flex-1">
                <Label htmlFor="product-state">State</Label>
                <Select name="state" value={selectedState} onValueChange={handleStateChange}>
                  <SelectTrigger id="product-state" className="w-full">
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
              <div className="flex items-center justify-center py-0.5 sm:pb-2.5">
                <ChevronRight
                  aria-hidden="true"
                  className={cn(
                    "size-4 shrink-0 rotate-90 transition-colors duration-300 sm:rotate-0",
                    selectedState ? "text-primary" : "text-muted-foreground/50",
                  )}
                />
              </div>
              <div className="flex flex-col gap-1.5 sm:flex-1">
                <Label htmlFor="product-district">District</Label>
                <Select
                  key={selectedState}
                  name="district"
                  value={selectedDistrict}
                  onValueChange={(next) => next && setSelectedDistrict(next)}
                  disabled={!selectedState}
                >
                  <SelectTrigger id="product-district" className="w-full">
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
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="product-village" className="flex items-center gap-1.5">
                  Village
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Optional
                  </span>
                </Label>
                <Input id="product-village" name="village" placeholder="Mudigere" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="product-locality" className="flex items-center gap-1.5">
                  Locality
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Optional
                  </span>
                </Label>
                <Input id="product-locality" name="locality" placeholder="Near NH-73" />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="flex items-center gap-1.5">
              Map location
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                Optional
              </span>
            </Label>
            {selectedLocation ? (
              <div className="flex animate-in items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3 fade-in zoom-in-95 duration-300">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <MapPin className="size-5" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-semibold text-foreground">Location selected</span>
                  <span className="truncate text-xs text-muted-foreground tabular-nums">
                    {selectedLocation.lat.toFixed(4)}, {selectedLocation.lng.toFixed(4)}
                  </span>
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  onClick={() => setLocationPickerOpen(true)}
                >
                  Change
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLocationPickerOpen(true)}
                className="group flex w-full touch-manipulation items-center gap-3 rounded-xl border-2 border-dashed border-border bg-muted/30 p-3.5 text-left outline-none transition-colors duration-200 hover:border-primary/50 hover:bg-primary/5 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-105">
                  <MapPin className="size-5" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-semibold text-foreground">
                    Select location on map
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Pin the exact spot — helps buyers find it faster
                  </span>
                </span>
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </button>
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
        title="Select product location"
        description="Tap the map to place a pin at the product's location, or use your current location. Nothing is saved until you confirm."
        onConfirm={(lat, lng) => setSelectedLocation({ lat, lng })}
      />

      <Card
        className="animate-in fade-in slide-in-from-bottom-2 duration-500"
        style={{ animationDelay: "225ms" }}
      >
        <CardContent className="flex flex-col gap-5">
          <div>
            <h2 className="font-semibold text-foreground">Photos</h2>
            <p className="text-sm text-muted-foreground">
              Up to {MAX_PRODUCT_IMAGES} photos. The first photo is used as the cover image.
              Optional — you can publish without photos.
            </p>
          </div>

          <input
            ref={fileInputRef}
            id="product-images"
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
                {index === 0 && (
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

            {images.length < MAX_PRODUCT_IMAGES && (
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
            {images.length} of {MAX_PRODUCT_IMAGES} photos. JPEG, PNG, or WEBP, up to{" "}
            {MAX_IMAGE_SIZE_BYTES / (1024 * 1024)}MB each.
          </p>
        </CardContent>
      </Card>

      <SubmitButton
        size="lg"
        className="w-full gap-2"
        pendingText={uploadPhase === "uploading" ? "Uploading photos…" : "Publishing…"}
      >
        Publish Product
      </SubmitButton>
    </form>
  );
}
