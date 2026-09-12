"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import {
  ImagePlus,
  IndianRupee,
  Loader2,
  Store,
  Tag,
  Tractor,
  Wrench,
  X,
} from "lucide-react";
import Image from "next/image";
import { useActionState, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";

import { SubmitButton } from "@/components/auth/submit-button";
import { EquipmentServiceSuccessScreen, type EquipmentServiceSuccessSummary } from "@/components/equipment-services/equipment-service-success-screen";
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
import {
  initialEquipmentServiceActionState,
  type EquipmentServiceActionState,
} from "@/lib/equipment-services/action-state";
import { createEquipmentServiceAction, updateEquipmentServiceAction } from "@/lib/equipment-services/actions";
import { CONDITION_LABEL, formatEquipmentServicePrice, PRICING_TYPE_LABEL } from "@/lib/equipment-services/format";
import type {
  EquipmentCondition,
  EquipmentServiceCategory,
  EquipmentServiceImageRecord,
  EquipmentServiceListingType,
  EquipmentServiceRecord,
  PricingType,
} from "@/lib/equipment-services/types";
import {
  EQUIPMENT_CONDITIONS,
  MAX_BRAND_LENGTH,
  MAX_EQUIPMENT_SERVICE_IMAGES,
  MAX_LOCATION_NOTE_LENGTH,
  MAX_MODEL_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_UNIT_LABEL_LENGTH,
  MIN_DESCRIPTION_LENGTH,
  MIN_TITLE_LENGTH,
  MIN_YEAR,
  MAX_YEAR,
  PRICING_TYPES,
  pricingTypeRequiresAmount,
} from "@/lib/equipment-services/validation";
import { isValidImageFile, MAX_IMAGE_SIZE_BYTES } from "@/lib/listings/validation";
import {
  deleteEquipmentServiceImageObjectFromBrowser,
  uploadEquipmentServiceImageFromBrowser,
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

/** Plain text/JSON fields submitted as-is — mirrors `BASIC_SUBMISSION_KEYS` in `list-product-form.tsx`. */
const BASIC_SUBMISSION_KEYS = [
  "listingType",
  "categoryId",
  "title",
  "description",
  "brand",
  "model",
  "year",
  "condition",
  "pricingType",
  "priceAmount",
  "unitLabel",
  "locationNote",
];

/** Optional vendor/store fields — shares the exact same `vendor_profiles` shape/fields as products' form. */
const VENDOR_SUBMISSION_KEYS = [
  "businessName",
  "businessDescription",
  "whatsappNumber",
  "storeAddress",
  "gstin",
];

function FormSectionHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Tag;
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
 * "List Your Equipment/Service" / "Edit Listing". Mirrors
 * `ListProductForm`'s structure/upload flow closely (client-side-upload-
 * then-submit, `formInstance` remount-on-success reset, edit-mode existing-
 * images bookkeeping) — see that file's own doc comments for the "why"
 * behind each of those. `mode="edit"` reuses this exact same form rather
 * than duplicating it.
 *
 * Both `equipmentCategories` and `serviceCategories` are passed in (not
 * just the one matching `initialListing`'s type) so switching the
 * Equipment/Service radio client-side never needs a refetch — the whole
 * category list for both trees was already loaded server-side once.
 *
 * The "Your Store" section is byte-for-byte the same fields/behavior as
 * `ListProductForm`'s — both write to the one shared `vendor_profiles` row
 * keyed by `auth.uid()`, never a duplicate profile.
 */
export function ListEquipmentServiceForm({
  ownerId,
  equipmentCategories,
  serviceCategories,
  initialVendorProfile,
  mode = "create",
  listingId,
  initialListing,
  initialImages,
}: {
  ownerId: string;
  equipmentCategories: EquipmentServiceCategory[];
  serviceCategories: EquipmentServiceCategory[];
  initialVendorProfile?: VendorProfile | null;
  mode?: "create" | "edit";
  listingId?: string;
  initialListing?: EquipmentServiceRecord;
  initialImages?: EquipmentServiceImageRecord[];
}) {
  const [formInstance, setFormInstance] = useState(0);
  return (
    <ListEquipmentServiceFormFields
      key={formInstance}
      ownerId={ownerId}
      equipmentCategories={equipmentCategories}
      serviceCategories={serviceCategories}
      initialVendorProfile={initialVendorProfile}
      mode={mode}
      listingId={listingId}
      initialListing={initialListing}
      initialImages={initialImages}
      onListAnother={() => setFormInstance((n) => n + 1)}
    />
  );
}

function ListEquipmentServiceFormFields({
  ownerId,
  equipmentCategories,
  serviceCategories,
  initialVendorProfile,
  mode,
  listingId,
  initialListing,
  initialImages,
  onListAnother,
}: {
  ownerId: string;
  equipmentCategories: EquipmentServiceCategory[];
  serviceCategories: EquipmentServiceCategory[];
  initialVendorProfile?: VendorProfile | null;
  mode: "create" | "edit";
  listingId?: string;
  initialListing?: EquipmentServiceRecord;
  initialImages?: EquipmentServiceImageRecord[];
  onListAnother: () => void;
}) {
  const isEdit = mode === "edit";
  const [uploadPhase, setUploadPhase] = useState<"idle" | "uploading" | "creating">("idle");
  const [resultSummary, setResultSummary] = useState<EquipmentServiceSuccessSummary | null>(null);

  const [existingImages, setExistingImages] = useState<EquipmentServiceImageRecord[]>(
    initialImages ?? [],
  );
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);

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

  const [listingType, setListingType] = useState<EquipmentServiceListingType>(
    initialListing?.listingType ?? "equipment",
  );
  const categories = listingType === "service" ? serviceCategories : equipmentCategories;
  const [categoryId, setCategoryId] = useState(
    initialListing?.categoryId ?? equipmentCategories[0]?.id ?? "",
  );
  const [pricingType, setPricingType] = useState<PricingType>(initialListing?.pricingType ?? "fixed");
  const [condition, setCondition] = useState<EquipmentCondition | "">(initialListing?.condition ?? "");
  const [titleLength, setTitleLength] = useState(initialListing?.title?.length ?? 0);

  function handleListingTypeChange(next: EquipmentServiceListingType | null) {
    if (!next) return;
    setListingType(next);
    // Category options are entirely disjoint per type — switching type
    // always resets to the first category of the new list, mirroring how
    // list-your-land-form.tsx resets district when state changes.
    const nextCategories = next === "service" ? serviceCategories : equipmentCategories;
    setCategoryId(nextCategories[0]?.id ?? "");
  }

  const categoryItems = useMemo(
    () => categories.map((category) => ({ value: category.id, label: category.name })),
    [categories],
  );
  const pricingTypeItems = useMemo(
    () => PRICING_TYPES.map((type) => ({ value: type, label: PRICING_TYPE_LABEL[type] })),
    [],
  );

  function buildResultSummary(formData: FormData): EquipmentServiceSuccessSummary {
    const title = String(formData.get("title") ?? "");
    const submittedCategoryId = String(formData.get("categoryId") ?? "");
    const priceAmountRaw = formData.get("priceAmount");
    const priceAmount = priceAmountRaw ? Number(priceAmountRaw) : null;
    const submittedPricingType = String(formData.get("pricingType") ?? "fixed") as PricingType;
    return {
      title,
      priceLabel: formatEquipmentServicePrice({ pricingType: submittedPricingType, priceAmount }),
      categoryName:
        [...equipmentCategories, ...serviceCategories].find((category) => category.id === submittedCategoryId)
          ?.name ?? null,
      imageUrl: existingImages[0]?.imageUrl ?? imageItems[0]?.previewUrl ?? null,
    };
  }

  async function handleCreate(
    prevState: EquipmentServiceActionState,
    formData: FormData,
  ): Promise<EquipmentServiceActionState> {
    const imageFiles = formData
      .getAll("images")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (imageFiles.length > MAX_EQUIPMENT_SERVICE_IMAGES) {
      return { status: "error", message: `You can upload up to ${MAX_EQUIPMENT_SERVICE_IMAGES} photos.` };
    }

    const newListingId = generateUUID();
    const uploaded: { path: string; url: string }[] = [];

    if (imageFiles.length > 0) {
      setUploadPhase("uploading");
      for (const [index, file] of imageFiles.entries()) {
        try {
          const result = await uploadEquipmentServiceImageFromBrowser(ownerId, newListingId, index, file);
          uploaded.push({ path: result.path, url: result.publicUrl });
        } catch (error) {
          console.error("List Your Equipment/Service: image upload failed", error);
          await Promise.all(uploaded.map((image) => deleteEquipmentServiceImageObjectFromBrowser(image.path)));
          setUploadPhase("idle");
          return { status: "error", message: "One of your photos failed to upload. Please try again." };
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
    submission.set("listingId", newListingId);
    submission.set("uploadedImages", JSON.stringify(uploaded));

    const result = await createEquipmentServiceAction(prevState, submission);
    setUploadPhase("idle");
    if (result.status === "success" || result.status === "partial") {
      setResultSummary(buildResultSummary(formData));
    }
    return result;
  }

  async function handleUpdate(
    prevState: EquipmentServiceActionState,
    formData: FormData,
  ): Promise<EquipmentServiceActionState> {
    const imageFiles = formData
      .getAll("images")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (existingImages.length + imageFiles.length > MAX_EQUIPMENT_SERVICE_IMAGES) {
      return { status: "error", message: `You can upload up to ${MAX_EQUIPMENT_SERVICE_IMAGES} photos.` };
    }

    const uploaded: { path: string; url: string }[] = [];
    if (imageFiles.length > 0) {
      setUploadPhase("uploading");
      for (const [index, file] of imageFiles.entries()) {
        try {
          const result = await uploadEquipmentServiceImageFromBrowser(
            ownerId,
            listingId as string,
            existingImages.length + index,
            file,
          );
          uploaded.push({ path: result.path, url: result.publicUrl });
        } catch (error) {
          console.error("Edit Listing: image upload failed", error);
          await Promise.all(uploaded.map((image) => deleteEquipmentServiceImageObjectFromBrowser(image.path)));
          setUploadPhase("idle");
          return { status: "error", message: "One of your photos failed to upload. Please try again." };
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
    submission.set("listingId", listingId as string);
    submission.set("uploadedImages", JSON.stringify(uploaded));
    submission.set("removedImageIds", JSON.stringify(removedImageIds));

    const result = await updateEquipmentServiceAction(prevState, submission);
    setUploadPhase("idle");
    if (result.status === "success" || result.status === "partial") {
      setResultSummary(buildResultSummary(formData));
    }
    return result;
  }

  const [state, formAction] = useActionState<EquipmentServiceActionState, FormData>(
    isEdit ? handleUpdate : handleCreate,
    initialEquipmentServiceActionState,
  );

  const errorAlertRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status === "error") {
      errorAlertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [state]);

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
    const roomRemaining = Math.max(0, MAX_EQUIPMENT_SERVICE_IMAGES - existingImages.length);
    const overflow = combined.length > roomRemaining;
    const next = combined.slice(0, roomRemaining);

    setImages(next);
    syncFileInput(next);
    setImageNotice(
      sawInvalid
        ? `Some files were skipped — photos must be JPEG, PNG, or WEBP and under ${MAX_IMAGE_SIZE_BYTES / (1024 * 1024)}MB.`
        : overflow
          ? `Only the first ${MAX_EQUIPMENT_SERVICE_IMAGES} photos were kept.`
          : null,
    );
  }

  function handleRemoveImage(indexToRemove: number) {
    const next = images.filter((_, index) => index !== indexToRemove);
    setImages(next);
    syncFileInput(next);
    setImageNotice(null);
  }

  function handleRemoveExistingImage(imageId: string) {
    setExistingImages((prev) => prev.filter((image) => image.id !== imageId));
    setRemovedImageIds((prev) => [...prev, imageId]);
  }

  const totalImageCount = existingImages.length + images.length;

  if (state.status === "success" || state.status === "partial") {
    return (
      <EquipmentServiceSuccessScreen
        mode={mode}
        listingId={state.listingId}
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
          <FormSectionHeader icon={Tag} title="What are you listing?" />

          <div className="flex flex-col gap-2">
            <Label id="listing-type-label">Equipment or Service</Label>
            <RadioGroup
              aria-labelledby="listing-type-label"
              name="listingType"
              value={listingType}
              onValueChange={(next) => handleListingTypeChange(next as EquipmentServiceListingType)}
              className="grid grid-cols-2 gap-2"
            >
              <Radio.Root
                value="equipment"
                className={cn(
                  "flex touch-manipulation flex-col items-center justify-center gap-1 rounded-lg border-2 border-border bg-card px-1.5 py-2.5 text-center text-muted-foreground outline-none transition-all duration-200 select-none",
                  "hover:border-primary/40 hover:text-foreground",
                  "focus-visible:ring-3 focus-visible:ring-ring/50",
                  "data-checked:border-primary data-checked:bg-primary/8 data-checked:text-primary",
                )}
              >
                <Tractor className="size-5" aria-hidden="true" />
                <span className="text-sm font-medium">Equipment</span>
              </Radio.Root>
              <Radio.Root
                value="service"
                className={cn(
                  "flex touch-manipulation flex-col items-center justify-center gap-1 rounded-lg border-2 border-border bg-card px-1.5 py-2.5 text-center text-muted-foreground outline-none transition-all duration-200 select-none",
                  "hover:border-primary/40 hover:text-foreground",
                  "focus-visible:ring-3 focus-visible:ring-ring/50",
                  "data-checked:border-primary data-checked:bg-primary/8 data-checked:text-primary",
                )}
              >
                <Wrench className="size-5" aria-hidden="true" />
                <span className="text-sm font-medium">Service</span>
              </Radio.Root>
            </RadioGroup>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="listing-category">Category</Label>
            <Select
              items={categoryItems}
              name="categoryId"
              value={categoryId}
              onValueChange={(next) => next && setCategoryId(next)}
            >
              <SelectTrigger id="listing-category" className="w-full">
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
              <Label htmlFor="listing-title">Title</Label>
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
              id="listing-title"
              name="title"
              required
              minLength={MIN_TITLE_LENGTH}
              maxLength={MAX_TITLE_LENGTH}
              placeholder={listingType === "equipment" ? "Mahindra 575 DI Tractor" : "Tractor Ploughing Service"}
              defaultValue={initialListing?.title}
              onChange={(event) => setTitleLength(event.target.value.length)}
              className="h-11 text-base"
            />
          </div>

          {listingType === "equipment" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="listing-brand" className="flex items-center gap-1.5">
                  Brand
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Optional
                  </span>
                </Label>
                <Input
                  id="listing-brand"
                  name="brand"
                  maxLength={MAX_BRAND_LENGTH}
                  placeholder="e.g. Mahindra, John Deere"
                  defaultValue={initialListing?.brand ?? undefined}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="listing-model" className="flex items-center gap-1.5">
                  Model
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Optional
                  </span>
                </Label>
                <Input
                  id="listing-model"
                  name="model"
                  maxLength={MAX_MODEL_LENGTH}
                  placeholder="e.g. 575 DI"
                  defaultValue={initialListing?.model ?? undefined}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="listing-year" className="flex items-center gap-1.5">
                  Year
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Optional
                  </span>
                </Label>
                <Input
                  id="listing-year"
                  name="year"
                  type="number"
                  inputMode="numeric"
                  min={MIN_YEAR}
                  max={MAX_YEAR}
                  step={1}
                  placeholder="e.g. 2021"
                  defaultValue={initialListing?.year ?? undefined}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="listing-condition" className="flex items-center gap-1.5">
                  Condition
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Optional
                  </span>
                </Label>
                <Select
                  name="condition"
                  value={condition}
                  onValueChange={(next) => setCondition((next as EquipmentCondition) ?? "")}
                >
                  <SelectTrigger id="listing-condition" className="w-full">
                    <SelectValue placeholder="Not specified" />
                  </SelectTrigger>
                  <SelectContent>
                    {EQUIPMENT_CONDITIONS.map((option) => (
                      <SelectItem key={option} value={option}>
                        {CONDITION_LABEL[option]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="listing-description">Description</Label>
            <Textarea
              id="listing-description"
              name="description"
              required
              minLength={MIN_DESCRIPTION_LENGTH}
              maxLength={4000}
              rows={4}
              placeholder={
                listingType === "equipment"
                  ? "Condition, usage hours, attachments included, why you're selling…"
                  : "What the service covers, equipment used, typical turnaround…"
              }
              defaultValue={initialListing?.description}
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
            title="Pricing & Coverage"
            description="How is it priced, and where do you serve?"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-pricingType">Pricing type</Label>
              <Select
                items={pricingTypeItems}
                name="pricingType"
                value={pricingType}
                onValueChange={(value) => value && setPricingType(value as PricingType)}
              >
                <SelectTrigger id="listing-pricingType" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRICING_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {PRICING_TYPE_LABEL[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {pricingTypeRequiresAmount(pricingType) && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="listing-priceAmount">Price (₹)</Label>
                <Input
                  id="listing-priceAmount"
                  name="priceAmount"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  step="any"
                  required
                  placeholder="1500"
                  defaultValue={initialListing?.priceAmount ?? undefined}
                />
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-unitLabel" className="flex items-center gap-1.5">
                Unit label
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Optional
                </span>
              </Label>
              <Input
                id="listing-unitLabel"
                name="unitLabel"
                maxLength={MAX_UNIT_LABEL_LENGTH}
                placeholder="e.g. per 8hr shift"
                defaultValue={initialListing?.unitLabel ?? undefined}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="listing-locationNote" className="flex items-center gap-1.5">
                Location / coverage
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Optional
                </span>
              </Label>
              <Input
                id="listing-locationNote"
                name="locationNote"
                maxLength={MAX_LOCATION_NOTE_LENGTH}
                placeholder="e.g. Serves Mandya & Mysuru taluks"
                defaultValue={initialListing?.locationNote ?? undefined}
              />
            </div>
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
                ? "Saved to your vendor profile and reused for every listing — edit anytime."
                : "Optional — helps buyers trust and reach you. Saved to your vendor profile and reused next time."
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
              placeholder="What you offer, how long you've been trading, areas you serve…"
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
              Up to {MAX_EQUIPMENT_SERVICE_IMAGES} photos. The first photo is used as the cover image.
              {isEdit ? " Remove or add photos below." : " Optional — you can publish without photos."}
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
                <Image src={image.imageUrl} alt={`Photo ${index + 1}`} fill sizes="150px" className="object-cover" />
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

            {totalImageCount < MAX_EQUIPMENT_SERVICE_IMAGES && (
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
            {totalImageCount} of {MAX_EQUIPMENT_SERVICE_IMAGES} photos. JPEG, PNG, or WEBP, up to{" "}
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
