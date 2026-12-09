"use client";

import type { InvoiceData } from "@/lib/invoice/types";
import { invoiceDataSchema } from "@/lib/invoice/validation";
import dynamic from "next/dynamic";
import type React from "react";

const InvoicePDFViewer = dynamic(
  () => import("./invoice-pdf-viewer/InvoicePDFViewer"),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex items-center justify-center bg-muted">
        <p className="text-muted-foreground">Loading preview...</p>
      </div>
    ),
  },
);

interface InvoicePDFPreviewProps {
  invoiceData: InvoiceData;
}

const InvoicePDFPreview: React.FC<InvoicePDFPreviewProps> = ({
  invoiceData,
}) => {
  // Same gate the API and the download button use — a hand-rolled subset
  // of required fields drifted from the real schema before (it never
  // checked sender.phone, for one), leaving the preview showing stale data
  // while silently failing to save for a reason the user couldn't see.
  const hasValidData = invoiceDataSchema.safeParse(invoiceData).success;

  if (!hasValidData) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-muted">
        <p className="text-muted-foreground text-center p-4">
          Fill in the invoice details to see the preview
        </p>
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <InvoicePDFViewer invoiceData={invoiceData} />
    </div>
  );
};

export default InvoicePDFPreview;
