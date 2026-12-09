import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { saveInvoice } from "./storage.ts";
import type { InvoiceData } from "./types.ts";

const sample: InvoiceData = {
  sender: { name: "Acme", address: "1 St", email: "a@b.com", phone: "555" },
  recipient: { name: "Bob", address: "2 St" },
  invoiceNumber: "INV-1",
  issueDate: "2026-08-13",
  dueDate: "2026-08-20",
  items: [{ id: "1", description: "Work", quantity: 2, unitPrice: 50 }],
  taxEnabled: false,
  taxRate: 0,
};

const scope = globalThis as { window?: { localStorage: Storage } };
let original: { localStorage: Storage } | undefined;

beforeEach(() => {
  original = scope.window;
});

afterEach(() => {
  scope.window = original;
});

describe("saveInvoice", () => {
  it("returns true when the write succeeds", () => {
    const store = new Map<string, string>();
    scope.window = {
      localStorage: {
        setItem: (key: string, value: string) => void store.set(key, value),
      } as unknown as Storage,
    };
    assert.equal(saveInvoice(sample), true);
    assert.ok(store.get("tulkit_invoice_data")?.includes("INV-1"));
  });

  // The bug this guards: a quota-exceeded write used to be swallowed to
  // console.error only, with no way for the caller (or the user) to tell
  // "saved" from "looked saved, but a reload loses everything."
  it("returns false instead of throwing when the write fails", () => {
    scope.window = {
      localStorage: {
        setItem: () => {
          throw new DOMException("quota exceeded", "QuotaExceededError");
        },
      } as unknown as Storage,
    };
    assert.equal(saveInvoice(sample), false);
  });
});
