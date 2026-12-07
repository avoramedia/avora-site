import { describe, expect, it } from "vitest";
import { applyCode, clientRates, codeProblem, dollars, priceFor, standardPrice } from "@/lib/pricing";

describe("pricing", () => {
  it("reads standard prices", () => {
    expect(dollars("$1,350")).toBe(1350);
    expect(standardPrice("Walkthrough")).toBe(300);
  });
  it("uses a client's own rate until it ends", () => {
    const c = { custom_prices: { Walkthrough: 250 }, prices_until: "2027-03-31" };
    expect(priceFor("Walkthrough", clientRates(c, "2027-03-31"))).toBe(250);
    expect(priceFor("Walkthrough", clientRates(c, "2027-04-01"))).toBe(300);
    expect(priceFor("Walkthrough + Drone", clientRates(c, "2027-01-01"))).toBe(400);
  });
  it("applies codes", () => {
    expect(applyCode(300, { code: "A", percent_off: 10, amount_off: null })).toBe(270);
    expect(applyCode(300, { code: "B", percent_off: null, amount_off: 50 })).toBe(250);
    expect(applyCode(30, { code: "B", percent_off: null, amount_off: 50 })).toBe(0);
  });
  it("checks codes", () => {
    const c = { code: "X", percent_off: 10, amount_off: null, expires_on: "2027-01-01", max_uses: 2, uses: 1, active: true };
    expect(codeProblem(c, "2026-12-07")).toBeNull();
    expect(codeProblem(c, "2027-01-02")).toMatch(/expired/);
    expect(codeProblem({ ...c, uses: 2 }, "2026-12-07")).toMatch(/used up/);
    expect(codeProblem({ ...c, active: false }, "2026-12-07")).toMatch(/valid/);
    expect(codeProblem(null)).toMatch(/valid/);
  });
});
