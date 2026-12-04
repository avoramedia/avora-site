import { describe, expect, it } from "vitest";
import { buildDays, fromEasternLocal, toEasternLocal } from "@/lib/slots";
import { booking } from "@/content/site";

describe("booking slots", () => {
  const now = new Date("2026-12-04T16:00:00Z"); // Fri 11:00 AM ET

  it("never offers a time inside the minimum notice window", () => {
    const cutoff = now.getTime() + booking.minNoticeHours * 3600_000;
    for (const d of buildDays([], now)) for (const s of d.slots) if (s.open) expect(new Date(s.iso).getTime()).toBeGreaterThan(cutoff);
  });

  it("skips days Drew doesn't work (Sundays)", () => {
    const labels = buildDays([], now).map((d) => d.label);
    expect(labels.some((l) => l.startsWith("Sun"))).toBe(false);
    expect(labels.some((l) => l.startsWith("Sat"))).toBe(true);
  });

  it("uses Eastern wall-clock times, including across the DST change", () => {
    const winter = buildDays([], now)[0].slots[0];
    expect(winter.label).toBe("9:00 AM");
    expect(new Date(winter.iso).getUTCHours()).toBe(14); // EST = UTC-5
    const summer = buildDays([], new Date("2026-06-01T12:00:00Z"))[0].slots[0];
    expect(new Date(summer.iso).getUTCHours()).toBe(13); // EDT = UTC-4
  });

  it("marks booked times as taken", () => {
    const first = buildDays([], now)[0].slots.find((s) => s.open)!;
    const again = buildDays([first.iso], now)[0].slots.find((s) => s.iso === first.iso)!;
    expect(again.open).toBe(false);
  });

  it("round-trips admin shoot times in Eastern time", () => {
    const d = fromEasternLocal("2026-12-08T14:30")!;
    expect(d.toISOString()).toBe("2026-12-08T19:30:00.000Z");
    expect(toEasternLocal(d.toISOString())).toBe("2026-12-08T14:30");
  });
});
