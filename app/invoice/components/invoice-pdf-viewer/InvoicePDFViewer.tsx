"use client";

import type { InvoiceData } from "@/lib/invoice/types";
import { PDFViewer } from "@react-pdf/renderer";
import type React from "react";
import { useMemo } from "react";
import { InvoiceDocument } from "../../invoice-document";

interface InvoicePDFViewerProps {
  invoiceData: InvoiceData;
}

const InvoicePDFViewer: React.FC<InvoicePDFViewerProps> = ({ invoiceData }) => {
  // Generate a key based on critical fields to force remount on changes
  // This prevents React reconciliation bugs in @react-pdf/renderer
  // Deliberately NOT sender.name/recipient.name (or any other plain text
  // field): those change on every keystroke, and a full PDFViewer remount
  // re-decodes every embedded image from scratch. Only fields that change
  // the document's structure or embedded assets belong here.
  const dataKey = useMemo(() => {
    const parts = [
      invoiceData.templateKey || "default",
      invoiceData.logo ? "has-logo" : "no-logo",
      invoiceData.paymentInfo?.paymentQRCode ? "has-qr" : "no-qr",
      invoiceData.items.length,
      invoiceData.taxEnabled ? "tax-on" : "tax-off",
      invoiceData.currency,
    ];
    return parts.join("-");
  }, [
    invoiceData.templateKey,
    invoiceData.logo,
    invoiceData.paymentInfo?.paymentQRCode,
    invoiceData.items.length,
    invoiceData.taxEnabled,
    invoiceData.currency,
  ]);

  return (
    <PDFViewer
      key={dataKey}
      width="100%"
      height="100%"
      style={{ border: "none" }}
    >
      <InvoiceDocument invoiceData={invoiceData} />
    </PDFViewer>
  );
};

export default InvoicePDFViewer;
