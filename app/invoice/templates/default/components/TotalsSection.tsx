import type { InvoiceData } from "@/lib/invoice/types";
import { formatCurrency } from "@/lib/invoice/formatCurrency";
import { Text, View } from "@react-pdf/renderer";
import { defaultTemplateStyles } from "../styles";

const styles = defaultTemplateStyles;

interface TotalsSectionProps {
  invoiceData: InvoiceData;
}

export const DefaultTemplateTotalsSection = ({
  invoiceData,
}: TotalsSectionProps) => {
  const subtotal = invoiceData.items.reduce(
    (sum, item) => sum + (item.quantity || 0) * (item.unitPrice || 0),
    0,
  );
  const taxAmount = invoiceData.taxEnabled
    ? (subtotal * (invoiceData.taxRate || 0)) / 100
    : 0;
  const total = subtotal + taxAmount;
  const currency = invoiceData.currency || "$";
  const decimalSep = invoiceData.decimalSeparator || ",";
  const thousandSep = invoiceData.thousandSeparator || ".";

  return (
    <View style={styles.totalsTable}>
      <View style={styles.totalsRow}>
        <Text style={styles.totalsLabel}>Subtotal:</Text>
        <Text style={styles.value}>
          {formatCurrency(subtotal, currency, decimalSep, thousandSep)}
        </Text>
      </View>

      {invoiceData.taxEnabled && invoiceData.taxRate > 0 && (
        <View style={styles.totalsRow}>
          <Text style={styles.totalsLabel}>Tax ({invoiceData.taxRate}%):</Text>
          <Text style={styles.value}>
            {formatCurrency(taxAmount, currency, decimalSep, thousandSep)}
          </Text>
        </View>
      )}

      <View style={styles.totalsLastRow}>
        <Text style={styles.totalsLabel}>Total:</Text>
        <Text style={styles.value}>
          {formatCurrency(total, currency, decimalSep, thousandSep)}
        </Text>
      </View>
    </View>
  );
};
