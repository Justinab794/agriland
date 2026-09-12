"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import {
  CalendarClock,
  ImagePlus,
  IndianRupee,
  Loader2,
  Package,
  PackageCheck,
  PackagePlus,
  PackageX,
  Store,
  Tag,
  X,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";

import { SubmitButton } from "@/components/auth/submit-button";
import { TriStateField, type TriStateValue } from "@/components/listings/tri-state-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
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
import {
  MAX_BUSINESS_DESCRIPTION_LENGTH,
  MAX_BUSINESS_NAME_LENGTH,
  MAX_GSTIN_LENGTH,
  MAX_STORE_ADDRESS_LENGTH,
  MAX_WHATSAPP_NUMBER_LENGTH,
} from "@/lib/vendors/validation";
import type { VendorProfile } from "@/lib/vendors/types";

/** Plain text/JSON fields submitted as-is — mirrors `BASIC_SUBMISSION_KEYS` in `list-your-land-form.tsx`. No location fields (state/district/village/locality/latitude/longitude): removed from this form per the Agri Products & Prices UX revision — the `products` table keeps those columns for potential future use, but nothing here collects them, and `createProductAction` no longer requires them. */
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
  "availability",
];

/** Optional vendor/store fields (Agri Products & Prices UX revision) — submitted alongside the product and upserted into `public.vendor_profiles` by `createProductAction`, never a separate mandatory step. */
const VENDOR_SUBMISSION_KEYS = [
  "businessName",
  "businessDescription",
  "whatsappNumber",
  "storeAddress",
  "gstin",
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
 * "List Your Product" (Agri Products & Prices). Mirrors `ListYourLandForm`'s
 * structure/upload flow closely (see that file's own doc comments for the
 * "why" behind the client-side-upload-then-submit pattern, the
 * `formInstance` remount-on-success reset, etc.), condensed to fewer
 * sections per this step's "keep the form practical, not overly long"
 * requirement. Create-only for now — no edit mode, unlike listings.
 *
 * UX revision: product location fields (state/district/village/locality/map
 * pin) were removed entirely — V1 is moving away from location-based
 * product selling. In their place, an optional "Vendor / Store Details"
 * section lets a vendor describe their business once; it's prefilled from
 * `initialVendorProfile` (whatever they've already saved) and is never
 * required to publish a product.
 */
export function ListProductForm({
  vendorId,
  categories,
  initialVendorProfile,
}: {
  vendorId: string;
  categories: ProductCategory[];
  initialVendorProfile?: VendorProfile | null;
}) {
  const [formInstance, setFormInstance] = useState(0);
  return (
    <ListProductFormFields
      key={formInstance}
      vendorId={vendorId}
      categories={categories}
      initialVendorProfile={initialVendorProfile}
      onListAnother={() => setFormInstance((n) => n + 1)}
    />
  );
}

function ListProductFormFields({
  vendorId,
  categories,
  initialVendorProfile,
  onListAnother,
}: {
  vendorId: string;
  categories: ProductCategory[];
  initialVendorProfile?: VendorProfile | null;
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
    for (const key of VENDOR_SUBMISSION_KEYS) {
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

  // Category bug fix: Base UI's <Select.Value> only resolves a label from
  // items that have actually mounted inside the popup at least once — a
  // controlled `value` set before the user ever opens the dropdown falls
  // back to displaying the raw value (here, the category's uuid) instead of
  // its name. Passing `items` directly to `Select.Root` is the documented
  // fix (see node_modules/@base-ui/react/select's own SelectRoot.d.ts):
  // `<Select.Value>` renders the matching item's label from this map
  // immediately, without waiting for the popup to have opened. Applied to
  // both selects below that have a real, non-empty initial value (category
  // and price unit) — every other Select on this form starts at an empty
  // string, which already renders its placeholder correctly via a separate
  // code path.
  const categoryItems = useMemo(
    () => categories.map((category) => ({ value: category.id, label: category.name })),
    [categories],
  );
  const priceUnitItems = useMemo(
    () =>
      PRODUCT_PRICE_UNITS.map((unit) => ({ value: unit, label: PRODUCT_PRICE_UNIT_LABEL[unit] })),
    [],
  );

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
            <Link href="/products" className={cn(buttonVariants({ variant: "outline" }), "flex-1")}>
              Back to Marketplace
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
            <Select
              items={categoryItems}
              name="categoryId"
              value={categoryId}
              onValueChange={(next) => next && setCategoryId(next)}
            >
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
                  items={priceUnitItems}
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
            icon={Store}
            title="Your Store"
            description={
              initialVendorProfile
                ? "Saved to your vendor profile and reused for every product you list — edit anytime."
                : "Optional — helps buyers trust and reach you. Saved to your vendor profile and reused next time, so you won't need to retype it."
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="vendor-businessName" className="flex items-center gap-1.5">
                Store / Business name
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Optional
                </span>
              </Label>
              <Input
                id="vendor-businessName"
                name="businessName"
                maxLength={MAX_BUSINESS_NAME_LENGTH}
                placeholder="e.g. Sri Krishna Agro Traders"
                defaultValue={initialVendorProfile?.businessName ?? undefined}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="vendor-whatsappNumber" className="flex items-center gap-1.5">
                WhatsApp / Contact number
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Optional
                </span>
              </Label>
              <Input
                id="vendor-whatsappNumber"
                name="whatsappNumber"
                type="tel"
                maxLength={MAX_WHATSAPP_NUMBER_LENGTH}
                placeholder="e.g. 98765 43210"
                defaultValue={initialVendorProfile?.whatsappNumber ?? undefined}
              />
              <p className="text-xs text-muted-foreground">
                Separate from your AgriLand login phone — never overwritten by it.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="vendor-businessDescription" className="flex items-center gap-1.5">
              Business description
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                Optional
              </span>
            </Label>
            <Textarea
              id="vendor-businessDescription"
              name="businessDescription"
              maxLength={MAX_BUSINESS_DESCRIPTION_LENGTH}
              rows={3}
              placeholder="What you sell, how long you've been trading, areas you serve…"
              defaultValue={initialVendorProfile?.businessDescription ?? undefined}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="vendor-storeAddress" className="flex items-center gap-1.5">
                Store address / location description
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Optional
                </span>
              </Label>
              <Input
                id="vendor-storeAddress"
                name="storeAddress"
                maxLength={MAX_STORE_ADDRESS_LENGTH}
                placeholder="e.g. Near APMC Yard, Gate 2, Mysuru"
                defaultValue={initialVendorProfile?.storeAddress ?? undefined}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="vendor-gstin" className="flex items-center gap-1.5">
                GSTIN
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Optional
                </span>
              </Label>
              <Input
                id="vendor-gstin"
                name="gstin"
                maxLength={MAX_GSTIN_LENGTH}
                placeholder="e.g. 29ABCDE1234F1Z5"
                defaultValue={initialVendorProfile?.gstin ?? undefined}
              />
              <p className="text-xs text-muted-foreground">
                Shown to buyers only if you enter one. AgriLand does not verify this.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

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

          {uploadPhase === "uploading" && (
            <div className="flex items-center gap-2 rounded-lg bg-primary/5 px-3 py-2 text-sm text-primary">
              <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
              Uploading your photos…
            </div>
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
                {uploadPhase === "uploading" ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-foreground/40">
                    <Loader2 className="size-5 animate-spin text-background" aria-hidden="true" />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(index)}
                    aria-label={`Remove photo ${index + 1}`}
                    className="absolute top-1 right-1 flex size-6 touch-manipulation items-center justify-center rounded-full bg-foreground/70 text-background outline-none transition-colors hover:bg-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}

            {images.length < MAX_PRODUCT_IMAGES && (
              <button
                type="button"
                disabled={uploadPhase !== "idle"}
                onClick={() => fileInputRef.current?.click()}
                className="flex aspect-square touch-manipulation flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border text-muted-foreground outline-none transition-colors hover:border-primary/50 hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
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
