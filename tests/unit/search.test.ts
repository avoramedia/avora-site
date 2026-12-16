import { describe, expect, it } from "vitest";
import { addressCompare, matches } from "@/lib/search";

describe("listing search", () => {
  it("matches words in any order, partial words and street abbreviations", () => {
    expect(matches("oak 12", "12 Oak Street")).toBe(true);
    expect(matches("oak st.", "12 Oak Street")).toBe(true);
    expect(matches("12 oak street", "12 Oak St")).toBe(true);
    expect(matches("lin", "45 Linda Lane, Pittsburgh")).toBe(true);
    expect(matches("elm", "12 Oak Street")).toBe(false);
    expect(matches("  ", "anything")).toBe(true);
  });
  it("sorts A to Z by street, then house number", () => {
    const list = ["40 Oak Ln", "8 Elm St", "12 Oak Ln", "Monthly content"];
    expect([...list].sort(addressCompare)).toEqual(["8 Elm St", "Monthly content", "12 Oak Ln", "40 Oak Ln"]);
  });
});
