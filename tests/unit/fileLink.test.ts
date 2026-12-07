import { describe, expect, it } from "vitest";
import { signedFileLink, verifyFileLink } from "@/lib/fileLink";

describe("signed file links", () => {
  const now = Date.UTC(2026, 11, 7, 17);
  it("round-trips the file id and name", async () => {
    const link = await signedFileLink("s3cret", "1AbC_d-9", "217 Steed Ln - Film 16x9.mp4", now);
    expect(link).toMatch(/^\/files\/\d+-[\w-]{32}\/1AbC_d-9\//);
    expect(await verifyFileLink("s3cret", link, now)).toEqual({ fileId: "1AbC_d-9", name: "217 Steed Ln - Film 16x9.mp4" });
  });
  it("rejects a wrong secret, a swapped file, or an expired link", async () => {
    const link = await signedFileLink("s3cret", "fileA", "a.mp4", now);
    expect(await verifyFileLink("other", link, now)).toBeNull();
    expect(await verifyFileLink("s3cret", link.replace("fileA", "fileB"), now)).toBeNull();
    expect(await verifyFileLink("s3cret", link, now + 13 * 3600_000)).toBeNull();
    expect(await verifyFileLink("s3cret", "/files/hero.mp4", now)).toBeNull();
  });
});
