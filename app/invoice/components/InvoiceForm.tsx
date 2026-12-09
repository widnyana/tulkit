"use client";

import { formatNumber } from "@/lib/invoice/formatNumber";
import { createDefaultInvoiceData } from "@/lib/invoice/defaults";
import { sampleInvoiceData } from "@/lib/invoice/sample-data";
import { clearInvoice, saveInvoice } from "@/lib/invoice/storage";
import type { InvoiceData } from "@/lib/invoice/types";
import { SITE_HOST } from "@/lib/site";
import { invoiceDataSchema } from "@/lib/invoice/validation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  FileDown,
  FileUp,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import Image from "next/image";
import React, { useEffect, useRef, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface InvoiceFormProps {
  initialData: InvoiceData;
  onDataChange: (data: InvoiceData) => void;
  onExportJson: () => void;
  onImportClick: () => void;
}

const InvoiceForm: React.FC<InvoiceFormProps> = ({
  initialData,
  onDataChange,
  onExportJson,
  onImportClick,
}) => {
  const [logoPreview, setLogoPreview] = useState<string | null>(
    initialData.logo || null,
  );

  const form = useForm<InvoiceData>({
    resolver: zodResolver(invoiceDataSchema),
    defaultValues: initialData,
  });

  const {
    control,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  // Watch form values to calculate totals
  const items = watch("items");
  const taxEnabled = watch("taxEnabled");
  const taxRate = watch("taxRate");

  // Money display must match the templates: selected currency + separators
  const currency = watch("currency") || "$";
  const decimalSep = watch("decimalSeparator") || ",";
  const thousandSep = watch("thousandSeparator") || ".";

  // Calculate totals
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0,
  );
  const taxAmount = taxEnabled ? subtotal * (taxRate / 100) : 0;
  const total = subtotal + taxAmount;

  // Last validation failure reported to the user, so an unfixed field
  // doesn't re-toast the identical message on every debounce tick.
  const lastSaveErrorRef = useRef<string | null>(null);

  // Effect to debounce saving to localStorage.
  useEffect(() => {
    // One shared timer: watch()'s per-change callback doesn't get its
    // previous return value invoked as cleanup (that's a useEffect
    // convention, not something this subscription honors), so without an
    // explicit clear here every keystroke left its own 500ms timer running
    // — harmless when they all resolve to the same final value, but wasteful,
    // and an easy source of surprise if the firing order ever changes.
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const subscription = watch((value) => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        // Validate the current form data before saving. A failure here
        // used to be silent: nothing saved, nothing reached the live
        // preview/download, and the user had no way to know why — any one
        // invalid or still-empty required field (even one unrelated to
        // what they just changed) quietly froze the whole invoice on
        // stale data.
        const validated = invoiceDataSchema.safeParse(value);
        if (validated.success) {
          // The live preview/download still work from in-memory state even
          // when the persist fails — only a reload loses the work — but the
          // user needs to know that's the deal they're getting right now.
          const persisted = saveInvoice(validated.data);
          const message = persisted
            ? null
            : "Couldn't save to local storage (quota exceeded?) — your changes won't survive a reload.";
          if (message !== lastSaveErrorRef.current) {
            lastSaveErrorRef.current = message;
            if (message) toast.error(message);
          }
          onDataChange(validated.data);
          return;
        }
        const issue = validated.error.issues[0];
        const message = issue
          ? `Not saved yet: ${issue.path.join(".") || "form"} — ${issue.message}`
          : "Not saved yet: invoice data is invalid";
        if (lastSaveErrorRef.current !== message) {
          lastSaveErrorRef.current = message;
          toast.error(message);
        }
      }, 500); // 500ms debounce
    });

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, [watch, onDataChange]);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check if it's an image file
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }

    // Check file size (2MB)
    if (file.size > 2000 * 1024) {
      toast.error("Image size should be less than 2MB");
      return;
    }

    // Convert any image format to PNG for @react-pdf/renderer compatibility
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        // Create canvas to convert image
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        if (!ctx) {
          toast.error("Failed to process image");
          return;
        }

        // Set canvas size to image size (max 800x800 to keep file size reasonable)
        const maxSize = 800;
        let width = img.width;
        let height = img.height;

        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = (height / width) * maxSize;
            width = maxSize;
          } else {
            width = (width / height) * maxSize;
            height = maxSize;
          }
        }

        canvas.width = width;
        canvas.height = height;

        // Flatten alpha: canvas defaults to an RGBA context, and an RGBA
        // PNG from an otherwise-opaque source image has tripped up PDF
        // image decoders before. Paint an opaque background first so the
        // exported PNG is RGB.
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to PNG base64
        const pngBase64 = canvas.toDataURL("image/png");

        console.log("Logo converted to PNG, length:", pngBase64.length);
        setLogoPreview(pngBase64);
        setValue("logo", pngBase64);
        toast.success("Logo uploaded successfully");
      };

      img.onerror = () => {
        toast.error("Failed to load image. Please try a different file.");
      };

      img.src = event.target?.result as string;
    };

    reader.onerror = () => {
      toast.error("Failed to read file");
    };

    reader.readAsDataURL(file);
  };

  const removeLogo = () => {
    setLogoPreview(null);
    setValue("logo", undefined);
    toast.success("Logo removed");
  };

  const addItem = () => {
    append({
      id: Date.now().toString(),
      description: "New item",
      quantity: 1,
      unitPrice: 0,
      notes: "",
    });
  };

  const removeItem = (index: number) => {
    remove(index);
  };

  // Demo: populate the form with a complete sample so the live preview renders.
  // Preserves the user's selected template so they can compare each template.
  // The existing debounced `watch` subscription then validates, saves, and
  // propagates — no extra save wiring. logoPreview is local state init from
  // mount, so sync it to the sample's logo (or null) so the thumbnail matches
  // the reset form state.
  const handleLoadSample = () => {
    const templateKey = form.getValues("templateKey") ?? "default";
    form.reset({ ...sampleInvoiceData, templateKey });
    setLogoPreview(sampleInvoiceData.logo ?? null);
    toast.success("Sample loaded — switch templates to compare");
  };

  // Nuke all changes: clear persisted data, reset the form to a fresh default
  // invoice (with current dates), and drop the local logo thumbnail. Guarded by
  // a native confirm since this is destructive and cannot be undone.
  const handleReset = () => {
    if (
      !window.confirm(
        "Reset the invoice? This clears all fields and cannot be undone.",
      )
    ) {
      return;
    }
    const fresh = createDefaultInvoiceData();
    clearInvoice();
    form.reset(fresh);
    setLogoPreview(null);
    // The debounced watch subscription only propagates schema-valid data, and a
    // fresh invoice has empty (required) sender fields — so push it to the parent
    // directly, otherwise the preview keeps showing the pre-reset invoice.
    onDataChange(fresh);
    toast.success("Invoice reset");
  };

  return (
    <form className="space-y-6 p-4 text-foreground">
      <div className="flex flex-wrap gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onExportJson}
              className="shrink-0 inline-flex items-center whitespace-nowrap px-4 py-1.5 text-sm font-medium border border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300 rounded-lg transition-colors hover:bg-green-100 dark:hover:bg-green-900"
            >
              <FileDown className="w-4 h-4 mr-2" />
              Export JSON
            </button>
          </TooltipTrigger>
          <TooltipContent>Download invoice data as a JSON file</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onImportClick}
              className="shrink-0 inline-flex items-center whitespace-nowrap px-4 py-1.5 text-sm font-medium border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300 rounded-lg transition-colors hover:bg-amber-100 dark:hover:bg-amber-900"
            >
              <FileUp className="w-4 h-4 mr-2" />
              Import JSON
            </button>
          </TooltipTrigger>
          <TooltipContent>Load invoice data from a JSON file</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={handleReset}
              className="shrink-0 inline-flex items-center whitespace-nowrap ml-auto px-4 py-1.5 text-sm font-medium border border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300 rounded-lg transition-colors hover:bg-red-100 dark:hover:bg-red-900"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset
            </button>
          </TooltipTrigger>
          <TooltipContent>
            Clear all fields and start a fresh invoice
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={handleLoadSample}
              className="shrink-0 inline-flex items-center whitespace-nowrap px-4 py-1.5 text-sm font-medium border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300 rounded-lg transition-colors hover:bg-blue-100 dark:hover:bg-blue-900"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Load sample
            </button>
          </TooltipTrigger>
          <TooltipContent>Fill the form with example data</TooltipContent>
        </Tooltip>
      </div>

      {/* Template and Currency Settings */}
      <div className="border-b border-border pb-6">
        <h3 className="text-base font-semibold text-foreground mb-4">
          Template & Currency Settings
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Template Selector */}
          <div className="space-y-2">
            <Controller
              name="templateKey"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Template
                  </label>
                  <select
                    {...field}
                    className="w-full px-3 py-2 border text-foreground  border-input rounded-md"
                    value={field.value}
                  >
                    <option value="default">Default Template</option>
                    <option value="apex">Apex</option>
                    <option value="granite">Granite Ledger</option>
                    <option value="stripe">Stripe</option>
                    <option value="evergreen">Evergreen</option>
                  </select>
                </div>
              )}
            />
          </div>

          {/* Currency Symbol */}
          <div className="space-y-2">
            <Controller
              name="currency"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm text-foreground font-medium mb-1">
                    Currency Symbol
                  </label>
                  <select
                    {...field}
                    className="w-full px-3 py-2 border border-input text-foreground rounded-md"
                    value={field.value || "$"}
                  >
                    <option value="€">Euro - €</option>
                    <option value="$">US Dollar - $</option>
                    <option value="Rp">Indonesian Rupiah - Rp</option>
                    <option value="A$">Australian Dollar - A$</option>
                    <option value="R$">Brazilian Real - R$</option>
                    <option value="£">British Pound - £</option>
                    <option value="C$">Canadian Dollar - C$</option>
                    <option value="₹">Indian Rupee - ₹</option>
                    <option value="¥">Japanese Yen - ¥</option>
                    <option value="₽">Russian Ruble - ₽</option>
                    <option value="₩">South Korean Won - ₩</option>
                    <option value="kr">Swedish Krona - kr</option>
                    <option value="CHF">Swiss Franc - CHF</option>
                  </select>
                </div>
              )}
            />
          </div>

          {/* Decimal Separator */}
          <div className="space-y-2">
            <Controller
              name="decimalSeparator"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Decimal Separator
                  </label>
                  <select
                    {...field}
                    className="w-full px-3 py-2 border border-input rounded-md"
                    value={field.value || ","}
                  >
                    <option value=",">, (comma)</option>
                    <option value=".">. (period)</option>
                  </select>
                </div>
              )}
            />
          </div>

          {/* Thousand Separator */}
          <div className="space-y-2">
            <Controller
              name="thousandSeparator"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Thousand Separator
                  </label>
                  <select
                    {...field}
                    className="w-full px-3 py-2 border border-input rounded-md"
                    value={field.value || "."}
                  >
                    <option value=".">. (period)</option>
                    <option value=",">, (comma)</option>
                    <option value=" "> (space)</option>
                    <option value="">None</option>
                  </select>
                </div>
              )}
            />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 text-foreground md:grid-cols-2 gap-6">
        {/* Sender Information */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium">From</h3>
          <div className="space-y-2">
            <Controller
              name="sender.name"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Company Name
                  </label>
                  <input
                    {...field}
                    type="text"
                    maxLength={500}
                    className={`w-full px-3 py-2 border rounded-md ${errors.sender?.name ? "border-red-500" : "border-input"}`}
                    placeholder="Your company name"
                  />
                  {errors.sender?.name && (
                    <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                      {errors.sender.name.message}
                    </p>
                  )}
                </div>
              )}
            />
            <Controller
              name="sender.address"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Address
                  </label>
                  <textarea
                    {...field}
                    rows={3}
                    maxLength={1000}
                    className={`w-full px-3 py-2 border rounded-md ${errors.sender?.address ? "border-red-500" : "border-input"}`}
                    placeholder="Your address"
                  />
                  {errors.sender?.address && (
                    <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                      {errors.sender.address.message}
                    </p>
                  )}
                </div>
              )}
            />
            <Controller
              name="sender.email"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Email
                  </label>
                  <input
                    {...field}
                    type="email"
                    maxLength={320}
                    className={`w-full px-3 py-2 border rounded-md ${errors.sender?.email ? "border-red-500" : "border-input"}`}
                    placeholder="your@email.com"
                  />
                  {errors.sender?.email && (
                    <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                      {errors.sender.email.message}
                    </p>
                  )}
                </div>
              )}
            />
            <Controller
              name="sender.phone"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Phone
                  </label>
                  <input
                    {...field}
                    type="tel"
                    maxLength={50}
                    className={`w-full px-3 py-2 border rounded-md ${errors.sender?.phone ? "border-red-500" : "border-input"}`}
                    placeholder="Your phone number"
                  />
                  {errors.sender?.phone && (
                    <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                      {errors.sender.phone.message}
                    </p>
                  )}
                </div>
              )}
            />
          </div>
        </div>

        {/* Recipient Information */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Bill To</h3>
          <div className="space-y-2">
            <Controller
              name="recipient.name"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Client Name
                  </label>
                  <input
                    {...field}
                    type="text"
                    maxLength={500}
                    className={`w-full px-3 py-2 border rounded-md ${errors.recipient?.name ? "border-red-500" : "border-input"}`}
                    placeholder="Client name"
                  />
                  {errors.recipient?.name && (
                    <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                      {errors.recipient.name.message}
                    </p>
                  )}
                </div>
              )}
            />
            <Controller
              name="recipient.address"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Address
                  </label>
                  <textarea
                    {...field}
                    rows={3}
                    maxLength={1000}
                    className={`w-full px-3 py-2 border rounded-md ${errors.recipient?.address ? "border-red-500" : "border-input"}`}
                    placeholder="Client address"
                  />
                  {errors.recipient?.address && (
                    <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                      {errors.recipient.address.message}
                    </p>
                  )}
                </div>
              )}
            />
            <Controller
              name="recipient.email"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Email
                  </label>
                  <input
                    {...field}
                    type="email"
                    maxLength={320}
                    className={`w-full px-3 py-2 border rounded-md ${errors.recipient?.email ? "border-red-500" : "border-input"}`}
                    placeholder="client@email.com"
                  />
                  {errors.recipient?.email && (
                    <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                      {errors.recipient.email.message}
                    </p>
                  )}
                </div>
              )}
            />
            <Controller
              name="recipient.phone"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Phone
                  </label>
                  <input
                    {...field}
                    type="tel"
                    maxLength={50}
                    className={`w-full px-3 py-2 border rounded-md ${errors.recipient?.phone ? "border-red-500" : "border-input"}`}
                    placeholder="Client phone number"
                  />
                  {errors.recipient?.phone && (
                    <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                      {errors.recipient.phone.message}
                    </p>
                  )}
                </div>
              )}
            />
          </div>
        </div>
      </div>

      {/* Invoice Details & Logo */}
      <div className="border-b text-foreground border-border pb-6">
        <h3 className="text-base font-semibold text-foreground mb-4">
          Invoice Details & Logo
        </h3>

        {/* Invoice Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Controller
            name="invoiceNumber"
            control={control}
            render={({ field }) => (
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Invoice Number
                </label>
                <input
                  {...field}
                  type="text"
                  maxLength={100}
                  className={`w-full px-3 py-2 border rounded-md ${errors.invoiceNumber ? "border-red-500" : "border-input"}`}
                  placeholder="INV-001"
                />
                {errors.invoiceNumber && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                    {errors.invoiceNumber.message}
                  </p>
                )}
              </div>
            )}
          />
          <Controller
            name="issueDate"
            control={control}
            render={({ field }) => (
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Issue Date
                </label>
                <input
                  {...field}
                  type="date"
                  className={`w-full px-3 py-2 border rounded-md ${errors.issueDate ? "border-red-500" : "border-input"}`}
                />
                {errors.issueDate && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                    {errors.issueDate.message}
                  </p>
                )}
              </div>
            )}
          />
          <Controller
            name="dueDate"
            control={control}
            render={({ field }) => (
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Due Date
                </label>
                <input
                  {...field}
                  type="date"
                  className={`w-full px-3 py-2 border rounded-md ${errors.dueDate ? "border-red-500" : "border-input"}`}
                />
                {errors.dueDate && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                    {errors.dueDate.message}
                  </p>
                )}
              </div>
            )}
          />
        </div>

        {/* Logo Upload */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-foreground mb-1">
            Company Logo (Optional)
          </label>
          <div className="flex items-center space-x-4">
            <label className="flex flex-col items-center justify-center w-32 h-32 border-2 border-dashed border-input rounded-lg cursor-pointer bg-muted hover:bg-muted">
              {logoPreview ? (
                <div className="relative w-full h-full rounded-md overflow-hidden">
                  <Image
                    src={logoPreview}
                    alt="Logo preview"
                    fill
                    className="object-contain"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-8 h-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mt-2">Upload</p>
                </div>
              )}
              <input
                type="file"
                className="hidden"
                accept="image/*"
                onChange={handleLogoChange}
              />
            </label>
            {logoPreview && (
              <button
                type="button"
                onClick={removeLogo}
                className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-lg font-medium">Items</h3>
          <button
            type="button"
            onClick={addItem}
            className="flex items-center px-3 py-1 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            <Plus className="w-4 h-4 mr-1" />
            Add Item
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-muted">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Description
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Quantity
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Unit Price
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Total
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-card divide-y divide-border">
              {fields.map((field, index) => (
                <React.Fragment key={field.id}>
                  <tr>
                    <td className="px-4 py-2">
                      <Controller
                        name={`items.${index}.description`}
                        control={control}
                        render={({ field }) => (
                          <div>
                            <input
                              {...field}
                              type="text"
                              maxLength={2000}
                              className={`w-full px-2 py-1 border rounded ${errors.items?.[index]?.description ? "border-red-500" : "border-input"}`}
                              placeholder="Item description"
                            />
                            {errors.items?.[index]?.description && (
                              <p className="text-red-600 dark:text-red-400 text-xs mt-1">
                                {errors.items[index]?.description?.message}
                              </p>
                            )}
                          </div>
                        )}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <Controller
                        name={`items.${index}.quantity`}
                        control={control}
                        render={({ field }) => (
                          <input
                            {...field}
                            type="number"
                            min="0"
                            step="1"
                            className="w-20 px-2 py-1 border border-input rounded"
                            onChange={(e) =>
                              field.onChange(Number(e.target.value))
                            }
                          />
                        )}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <Controller
                        name={`items.${index}.unitPrice`}
                        control={control}
                        render={({ field }) => (
                          <input
                            {...field}
                            type="number"
                            min="0"
                            step="0.01"
                            className="w-24 px-2 py-1 border border-input rounded"
                            onChange={(e) =>
                              field.onChange(Number(e.target.value))
                            }
                          />
                        )}
                      />
                    </td>
                    <td className="px-4 py-2">
                      {currency}
                      {formatNumber(
                        (items[index]?.quantity || 0) *
                          (items[index]?.unitPrice || 0),
                        2,
                        decimalSep,
                        thousandSep,
                      )}
                    </td>
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="text-red-600 dark:text-red-400 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-1 border-t-0" colSpan={5}>
                      <Controller
                        name={`items.${index}.notes`}
                        control={control}
                        render={({ field }) => (
                          <input
                            {...field}
                            type="text"
                            maxLength={2000}
                            className="w-full px-2 py-1 border border-input rounded text-xs"
                            placeholder="Notes (optional)"
                          />
                        )}
                      />
                    </td>
                  </tr>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tax Settings */}
      <div className="border-b border-border pb-6">
        <h3 className="text-base font-semibold text-foreground mb-4">
          Tax Settings
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center">
            <Controller
              name="taxEnabled"
              control={control}
              render={({ field }) => (
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={field.value}
                    className="h-4 w-4 text-ring rounded"
                    onChange={(e) => field.onChange(e.target.checked)}
                    onBlur={field.onBlur}
                    name={field.name}
                    ref={field.ref}
                  />
                  <label className="ml-2 text-sm font-medium text-foreground cursor-pointer">
                    Apply Tax
                  </label>
                </div>
              )}
            />
          </div>
          {taxEnabled && (
            <div>
              <Controller
                name="taxRate"
                control={control}
                render={({ field }) => (
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">
                      Tax Rate (%)
                    </label>
                    <input
                      {...field}
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      className={`w-full px-3 py-2 border rounded-md ${errors.taxRate ? "border-red-500" : "border-input"}`}
                      placeholder="Tax rate"
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                    {errors.taxRate && (
                      <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                        {errors.taxRate.message}
                      </p>
                    )}
                  </div>
                )}
              />
            </div>
          )}
        </div>
      </div>

      {/* Payment Information */}
      <div className="border-b border-border pb-6">
        <h3 className="text-base font-semibold text-foreground mb-4">
          Payment Information (Optional)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          {/* Bank Name */}
          <div>
            <Controller
              name="paymentInfo.bankName"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Bank Name
                  </label>
                  <input
                    {...field}
                    type="text"
                    maxLength={500}
                    className="w-full px-3 py-2 border border-input rounded-md"
                    placeholder="e.g., Chase Bank"
                  />
                </div>
              )}
            />
          </div>

          {/* Account Name */}
          <div>
            <Controller
              name="paymentInfo.accountName"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Account Name
                  </label>
                  <input
                    {...field}
                    type="text"
                    maxLength={500}
                    className="w-full px-3 py-2 border border-input rounded-md"
                    placeholder="e.g., Acme Studio LLC"
                  />
                </div>
              )}
            />
          </div>

          {/* Account Number */}
          <div>
            <Controller
              name="paymentInfo.accountNumber"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Account Number
                  </label>
                  <input
                    {...field}
                    type="text"
                    maxLength={100}
                    className="w-full px-3 py-2 border border-input rounded-md"
                    placeholder="e.g., 1234567890"
                  />
                </div>
              )}
            />
          </div>

          {/* Routing/SWIFT Code */}
          <div>
            <Controller
              name="paymentInfo.routingCode"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Routing/SWIFT Code
                  </label>
                  <input
                    {...field}
                    type="text"
                    maxLength={100}
                    className="w-full px-3 py-2 border border-input rounded-md"
                    placeholder="e.g., CHASUS33"
                  />
                </div>
              )}
            />
          </div>
        </div>

        {/* Payment Methods */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-foreground mb-2">
            Accepted Payment Methods
          </label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {[
              "Bank Transfer",
              "ACH",
              "Credit Card",
              "PayPal",
              "Wire Transfer",
              "Cash",
              "Check",
            ].map((method) => (
              <Controller
                key={method}
                name="paymentInfo.paymentMethods"
                control={control}
                render={({ field }) => (
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="h-4 w-4 text-ring rounded"
                      checked={field.value?.includes(method) || false}
                      onChange={(e) => {
                        const currentMethods = field.value || [];
                        if (e.target.checked) {
                          field.onChange([...currentMethods, method]);
                        } else {
                          field.onChange(
                            currentMethods.filter((m) => m !== method),
                          );
                        }
                      }}
                    />
                    <span className="text-sm">{method}</span>
                  </label>
                )}
              />
            ))}
          </div>
        </div>

        {/* Payment QR Code */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-foreground mb-1">
            Payment QR Code (Optional)
          </label>
          <div className="flex items-center space-x-4">
            <label className="flex flex-col items-center justify-center w-32 h-32 border-2 border-dashed border-input rounded-lg cursor-pointer bg-muted hover:bg-muted">
              {watch("paymentInfo.paymentQRCode") ? (
                <div className="relative w-full h-full rounded-md overflow-hidden">
                  <Image
                    src={watch("paymentInfo.paymentQRCode") || ""}
                    alt="QR Code preview"
                    fill
                    className="object-contain"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-8 h-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mt-2">
                    Upload QR
                  </p>
                </div>
              )}
              <input
                type="file"
                className="hidden"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;

                  // Check if it's an image file
                  if (!file.type.startsWith("image/")) {
                    toast.error("Please upload an image file");
                    return;
                  }

                  // Check file size (1MB)
                  if (file.size > 1000 * 1024) {
                    toast.error("Image size should be less than 1MB");
                    return;
                  }

                  // Convert any image format to PNG for @react-pdf/renderer compatibility
                  const reader = new FileReader();
                  reader.onload = (event) => {
                    const img = new window.Image();
                    img.onload = () => {
                      // Create canvas to convert image
                      const canvas = document.createElement("canvas");
                      const ctx = canvas.getContext("2d");

                      if (!ctx) {
                        toast.error("Failed to process QR code");
                        return;
                      }

                      // Set canvas size (max 400x400 for QR codes)
                      const maxSize = 400;
                      let width = img.width;
                      let height = img.height;

                      if (width > maxSize || height > maxSize) {
                        if (width > height) {
                          height = (height / width) * maxSize;
                          width = maxSize;
                        } else {
                          width = (width / height) * maxSize;
                          height = maxSize;
                        }
                      }

                      canvas.width = width;
                      canvas.height = height;

                      // Flatten alpha: see the logo upload above for why.
                      ctx.fillStyle = "#ffffff";
                      ctx.fillRect(0, 0, width, height);
                      ctx.drawImage(img, 0, 0, width, height);

                      // Convert to PNG base64
                      const pngBase64 = canvas.toDataURL("image/png");

                      setValue("paymentInfo.paymentQRCode", pngBase64);
                      toast.success("QR code uploaded successfully");
                    };

                    img.onerror = () => {
                      toast.error(
                        "Failed to load QR code. Please try a different file.",
                      );
                    };

                    img.src = event.target?.result as string;
                  };

                  reader.onerror = () => {
                    toast.error("Failed to read file");
                  };

                  reader.readAsDataURL(file);
                }}
              />
            </label>
            {watch("paymentInfo.paymentQRCode") && (
              <button
                type="button"
                onClick={() => {
                  setValue("paymentInfo.paymentQRCode", undefined);
                  toast.success("QR code removed");
                }}
                className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Totals */}
      <div className="bg-muted p-4 rounded-md">
        <div className="flex justify-between mb-1">
          <span>Subtotal:</span>
          <span>
            {currency}
            {formatNumber(subtotal, 2, decimalSep, thousandSep)}
          </span>
        </div>
        {taxEnabled && (
          <div className="flex justify-between mb-1">
            <span>Tax ({taxRate}%):</span>
            <span>
              {currency}
              {formatNumber(taxAmount, 2, decimalSep, thousandSep)}
            </span>
          </div>
        )}
        <div className="flex justify-between font-bold text-lg mt-2 pt-2 border-t border-border">
          <span>Total:</span>
          <span>
            {currency}
            {formatNumber(total, 2, decimalSep, thousandSep)}
          </span>
        </div>
      </div>

      {/* Notes */}
      <div>
        <h3 className="text-base font-semibold text-foreground mb-4">
          Notes / Terms
        </h3>
        <div className="space-y-2">
          <Controller
            name="notes"
            control={control}
            render={({ field }) => (
              <div>
                <textarea
                  {...field}
                  rows={3}
                  maxLength={5000}
                  className="w-full px-3 py-2 border border-input rounded-md"
                  placeholder="Additional notes or terms"
                />
              </div>
            )}
          />
        </div>
      </div>

      {/* Footer branding */}
      <div>
        <Controller
          name="showBranding"
          control={control}
          render={({ field }) => (
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={field.value !== false}
                className="h-4 w-4 text-ring rounded"
                onChange={(e) => field.onChange(e.target.checked)}
                onBlur={field.onBlur}
                name={field.name}
                ref={field.ref}
              />
              <label className="ml-2 text-sm font-medium text-foreground cursor-pointer">
                {`Show "generated with ${SITE_HOST}" in the footer`}
              </label>
            </div>
          )}
        />
      </div>
    </form>
  );
};

export default InvoiceForm;
