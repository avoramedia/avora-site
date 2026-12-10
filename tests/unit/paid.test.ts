import { describe, expect, it } from "vitest";
import { cleanInvoiceUrl, hasFiles, isLocked, safeNext } from "@/lib/paid";

describe("paid lock", () => {
  it("locks only projects explicitly not paid", () => {
    expect(isLocked({ paid_at: null })).toBe(true);
    expect(isLocked({ paid_at: "2026-12-10T00:00:00Z" })).toBe(false);
    expect(isLocked({})).toBe(false); // column not added yet: nobody gets cut off
  });
  it("knows when there are files to lock", () => {
    expect(hasFiles({ status: "delivered" })).toBe(true);
    expect(hasFiles({ status: "editing" })).toBe(false);
    expect(hasFiles({ status: "editing", kind: "monthly", reels_done: 1 })).toBe(true);
  });
  it("keeps only https invoice links", () => {
    expect(cleanInvoiceUrl("  ")).toBeNull();
    expect(cleanInvoiceUrl("https://next.waveapps.com/abc/invoices/123")).toBe("https://next.waveapps.com/abc/invoices/123");
    expect(cleanInvoiceUrl("javascript:alert(1)")).toBe(false);
    expect(cleanInvoiceUrl("not a link")).toBe(false);
  });
  it("only sends sign-ins on to a portal project", () => {
    expect(safeNext("/portal/projects/0b1c-22")).toBe("/portal/projects/0b1c-22");
    expect(safeNext("//evil.com")).toBeNull();
    expect(safeNext("https://evil.com/portal/projects/x")).toBeNull();
    expect(safeNext("/portal/projects/x/../../admin")).toBeNull();
    expect(safeNext(undefined)).toBeNull();
  });
});
