/**
 * Parse a `yyyy-mm-dd` invoice date string into a local-time Date.
 *
 * `new Date("2026-08-14")` parses as UTC midnight. Rendering that with
 * `toLocaleDateString()` (no `timeZone` option) prints in the browser's
 * local zone, which is still the previous day for any negative UTC offset
 * — every invoice date printed one day early for anyone in the Americas.
 * The `Date(year, monthIndex, day)` constructor is local-time by
 * definition, so building the Date from the parsed parts sidesteps the
 * UTC round-trip entirely.
 */
export function parseInvoiceDate(dateString: string): Date {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}
