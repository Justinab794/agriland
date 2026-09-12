"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import {
  CalendarClock,
  ImagePlus,
  IndianRupee,
  Loader2,
  PackageCheck,
  PackagePlus,
  PackageX,
  Store,
  Tag,
  X,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import { useActionState, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";

import { SubmitButton } from "@/components/auth/submit-button";
import { TriStateField, type TriStateValue } from "@/components/listings/tri-state-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { createProductAction, updateProductAction } from "@/lib/products/actions";
import { formatProductPrice } from "@/lib/products/format";
import type {
  ProductAvailability,
  ProductCategory,
  ProductImageRecord,
  ProductPriceUnit,
  ProductRecord,
} from "@/lib/products/types";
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
import { ProductSuccessScreen, type ProductSuccessSummary } from "@/components/products/product-success-screen";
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
 * "List Your Product" / "Edit Product" (Agri Products & Prices). Mirrors
 * `ListYourLandForm`'s structure/upload flow closely (see that file's own
 * doc comments for the "why" behind the client-side-upload-then-submit
 * pattern, the `formInstance` remount-on-success reset, the edit-mode
 * existing-images bookkeeping, etc.), condensed to fewer sections per this
 * step's "keep the form practical, not overly long" requirement.
 *
 * `mode="edit"` (Part 5) reuses this exact same form rather than
 * duplicating it — same fields, same validation, same image pipeline —
 * with `productId`/`initialProduct`/`initialImages` supplied by the edit
 * route and `updateProductAction` used in place of `createProductAction`.
 *
 * UX revision: product location fields (state/district/village/locality/map
 * pin) were removed entirely — V1 is moving away from location-based
 * product selling. In their place, an optional "Vendor / Store Details"
 * section lets a vendor describe their business once; it's prefilled from
 * `initialVendorProfile` (whatever they've already saved) and is never
 * required to publish a product. Editing a product's vendor fields updates
 * that same profile row — never a second, duplicate one.
 */
export function ListProductForm({
  vendorId,
  categories,
  initialVendorProfile,
  mode = "create",
  productId,
  initialProduct,
  initialImages,
}: {
  vendorId: string;
  categories: ProductCategory[];
  initialVendorProfile?: VendorProfile | null;
  mode?: "create" | "edit";
  /** Required when `mode === "edit"` — the product being edited. */
  productId?: string;
  initialProduct?: ProductRecord;
  initialImages?: ProductImageRecord[];
}) {
  const [formInstance, setFormInstance] = useState(0);
  return (
    <ListProductFormFields
      key={formInstance}
      vendorId={vendorId}
      categories={categories}
      initialVendorProfile={initialVendorProfile}
      mode={mode}
      productId={productId}
      initialProduct={initialProduct}
      initialImages={initialImages}
      onListAnother={() => setFormInstance((n) => n + 1)}
    />
  );
}

function ListProductFormFields({
  vendorId,
  categories,
  initialVendorProfile,
  mode,
  productId,
  initialProduct,
  initialImages,
  onListAnother,
}: {
  vendorId: string;
  categories: ProductCategory[];
  initialVendorProfile?: VendorProfile | null;
  mode: "create" | "edit";
  productId?: string;
  initialProduct?: ProductRecord;
  initialImages?: ProductImageRecord[];
  onListAnother: () => void;
}) {
  const isEdit = mode === "edit";
  const [uploadPhase, setUploadPhase] = useState<"idle" | "uploading" | "creating">("idle");
  const [resultSummary, setResultSummary] = useState<ProductSuccessSummary | null>(null);

  // Edit mode only (Part 7) — the product's images already in Storage/DB.
  // Declared ahead of the submit handlers below so both can close over them
  // safely — a hook declared later in this component is still in the
  // temporal dead zone at the point those handlers are *defined*, even
  // though they're only ever *called* well after every hook above has
  // initialized (same reasoning as `list-your-land-form.tsx`'s own
  // `existingImages`/`removedImageIds`). `removedImageIds` is staged
  // client-side only; nothing is actually deleted until the form is
  // submitted (see handleUpdateProduct).
  const [existingImages, setExistingImages] = useState<ProductImageRecord[]>(initialImages ?? []);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);

  // Declared here (ahead of the submit handlers, same TDZ reasoning as
  // above) rather than down with the rest of the image-picker UI state,
  // specifically so `buildResultSummary` below can read `imageItems`
  // without the React Compiler's linter flagging a forward reference to a
  // memoized value.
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

  /**
   * Builds the success-screen product summary (Part 1/8) purely from
   * values already available client-side at the moment of submission —
   * the just-submitted `title`/`price`/`priceUnit` from `formData`, the
   * category name looked up from the already-loaded `categories` prop, and
   * a cover image from whichever photo will actually end up first (a
   * surviving existing photo in edit mode, else the first newly-selected
   * one). Never a re-fetch, never fabricated — exactly what was just sent.
   */
  function buildResultSummary(formData: FormData): ProductSuccessSummary {
    const title = String(formData.get("title") ?? "");
    const categoryId = String(formData.get("categoryId") ?? "");
    const price = Number(formData.get("price") ?? 0);
    const priceUnit = String(formData.get("priceUnit") ?? "per_unit") as ProductPriceUnit;
    return {
      title,
      priceLabel: formatProductPrice({ price, priceUnit }),
      categoryName: categories.find((category) => category.id === categoryId)?.name ?? null,
      imageUrl: existingImages[0]?.imageUrl ?? imageItems[0]?.previewUrl ?? null,
    };
  }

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
    const newProductId = generateUUID();
    const uploaded: { path: string; url: string }[] = [];

    if (imageFiles.length > 0) {
      setUploadPhase("uploading");
      for (const [index, file] of imageFiles.entries()) {
        try {
          const result = await uploadProductImageFromBrowser(vendorId, newProductId, index, file);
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
    submission.set("productId", newProductId);
    submission.set("uploadedImages", JSON.stringify(uploaded));

    const result = await createProductAction(prevState, submission);
    setUploadPhase("idle");
    if (result.status === "success" || result.status === "partial") {
      setResultSummary(buildResultSummary(formData));
    }
    return result;
  }

  /**
   * Edit mode's counterpart to `handleCreateProduct` above — same
   * upload-then-submit shape, but against the product's real, existing id
   * (never a freshly generated one) and with two extra concerns create
   * never had: how many photos already exist, and which of those the
   * vendor removed this session.
   */
  async function handleUpdateProduct(
    prevState: CreateProductActionState,
    formData: FormData,
  ): Promise<CreateProductActionState> {
    const imageFiles = formData
      .getAll("images")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (existingImages.length + imageFiles.length > MAX_PRODUCT_IMAGES) {
      return { status: "error", message: `You can upload up to ${MAX_PRODUCT_IMAGES} photos.` };
    }

    const uploaded: { path: string; url: string }[] = [];
    if (imageFiles.length > 0) {
      setUploadPhase("uploading");
      for (const [index, file] of imageFiles.entries()) {
        try {
          const result = await uploadProductImageFromBrowser(
            vendorId,
            productId as string,
            existingImages.length + index,
            file,
          );
          uploaded.push({ path: result.path, url: result.publicUrl });
        } catch (error) {
          console.error("Edit Product: image upload failed", error);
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
    submission.set("productId", productId as string);
    submission.set("uploadedImages", JSON.stringify(uploaded));
    submission.set("removedImageIds", JSON.stringify(removedImageIds));

    const result = await updateProductAction(prevState, submission);
    setUploadPhase("idle");
    if (result.status === "success" || result.status === "partial") {
      setResultSummary(buildResultSummary(formData));
    }
    return result;
  }

  const [state, formAction] = useActionState<CreateProductActionState, FormData>(
    isEdit ? handleUpdateProduct : handleCreateProduct,
    initialCreateProductActionState,
  );

  const errorAlertRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status === "error") {
      errorAlertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [state]);

  const [categoryId, setCategoryId] = useState(initialProduct?.categoryId ?? categories[0]?.id ?? "");
  const [priceUnit, setPriceUnit] = useState<ProductPriceUnit>(initialProduct?.priceUnit ?? "per_unit");
  const [availability, setAvailability] = useState<ProductAvailability>(
    initialProduct?.availability ?? "in_stock",
  );
  const [isOrganic, setIsOrganic] = useState<TriStateValue>(
    initialProduct?.isOrganic === true ? "true" : initialProduct?.isOrganic === false ? "false" : "",
  );
  const [titleLength, setTitleLength] = useState(initialProduct?.title?.length ?? 0);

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
    const roomRemaining = Math.max(0, MAX_PRODUCT_IMAGES - existingImages.length);
    const overflow = combined.length > roomRemaining;
    const next = combined.slice(0, roomRemaining);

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

  /** Edit mode only — stages an existing photo's removal client-side; nothing is actually deleted until the form is submitted (see `handleUpdateProduct`). */
  function handleRemoveExistingImage(imageId: string) {
    setExistingImages((prev) => prev.filter((image) => image.id !== imageId));
    setRemovedImageIds((prev) => [...prev, imageId]);
  }

  const totalImageCount = existingImages.length + images.length;

  if (state.status === "success" || state.status === "partial") {
    return (
      <ProductSuccessScreen
        mode={mode}
        productId={state.productId}
        message={state.message}
        isPartial={state.status === "partial"}
        summary={resultSummary}
        onListAnother={onListAnother}
      />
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
              defaultValue={initialProduct?.title}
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
                defaultValue={initialProduct?.brand ?? undefined}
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
              defaultValue={initialProduct?.description}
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
                  defaultValue={initialProduct?.price ?? undefined}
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
                defaultValue={initialProduct?.unitLabel ?? undefined}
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
              defaultValue={initialProduct?.quantityAvailable ?? undefined}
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
              {isEdit ? " Remove or add photos below." : " Optional — you can publish without photos."}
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
            {existingImages.map((image, index) => (
              <div
                key={image.id}
                className="group relative aspect-square overflow-hidden rounded-lg bg-muted ring-1 ring-border/80"
              >
                <Image
                  src={image.imageUrl}
                  alt={`Product photo ${index + 1}`}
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
                {uploadPhase === "uploading" ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-foreground/40">
                    <Loader2 className="size-5 animate-spin text-background" aria-hidden="true" />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(index)}
                    aria-label={`Remove photo ${existingImages.length + index + 1}`}
                    className="absolute top-1 right-1 flex size-6 touch-manipulation items-center justify-center rounded-full bg-foreground/70 text-background outline-none transition-colors hover:bg-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}

            {totalImageCount < MAX_PRODUCT_IMAGES && (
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
            {totalImageCount} of {MAX_PRODUCT_IMAGES} photos. JPEG, PNG, or WEBP, up to{" "}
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
        {isEdit ? "Save Changes" : "Publish Product"}
      </SubmitButton>
    </form>
  );
}
