import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseInvoiceDate } from "./parseInvoiceDate.ts";

describe("parseInvoiceDate", () => {
  it("round-trips year/month/day as local-time components, not UTC", () => {
    const date = parseInvoiceDate("2026-08-14");
    assert.equal(date.getFullYear(), 2026);
    assert.equal(date.getMonth(), 7); // August, 0-indexed
    assert.equal(date.getDate(), 14);
    assert.equal(date.getHours(), 0);
  });

  it("does not shift a day earlier regardless of the host timezone", () => {
    // The bug this guards: new Date("2026-08-14") parses as UTC midnight,
    // which toLocaleDateString() then renders a day early in any negative
    // UTC offset. getDate() on the local-time constructor must stay 14.
    const date = parseInvoiceDate("2026-01-01");
    assert.equal(date.getDate(), 1);
    assert.equal(date.getMonth(), 0);
  });
});
