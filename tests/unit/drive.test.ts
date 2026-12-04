import { describe, expect, it } from "vitest";
import { folderIdFrom } from "@/lib/drive";

describe("Drive folder links", () => {
  it("reads the id from the links Drive gives you", () => {
    expect(folderIdFrom("https://drive.google.com/drive/folders/1AbC_def-GHIjkl?usp=sharing")).toBe("1AbC_def-GHIjkl");
    expect(folderIdFrom("https://drive.google.com/drive/u/0/folders/1AbC_def-GHIjkl")).toBe("1AbC_def-GHIjkl");
    expect(folderIdFrom("https://drive.google.com/open?id=1AbC_def-GHIjkl")).toBe("1AbC_def-GHIjkl");
    expect(folderIdFrom("1AbC_def-GHIjkl")).toBe("1AbC_def-GHIjkl");
  });
  it("rejects things that aren't folder links", () => {
    expect(folderIdFrom("hello")).toBeNull();
    expect(folderIdFrom("https://example.com")).toBeNull();
    expect(folderIdFrom("")).toBeNull();
  });
});
