import { describe, expect, it } from "vitest";
import { buildDays, fits, fromEasternLocal, shootMinutes, toEasternLocal, travelMinutes, type Appt } from "@/lib/slots";
import { booking } from "@/content/site";

const now = new Date("2026-12-04T16:00:00Z"); // Fri Dec 4, 11:00 AM ET
const BEL_AIR = { lat: 39.5359, lon: -76.3483 };
const NEAR = { lat: 39.5459, lon: -76.3483 }; // ~0.7 mi away
const BALTIMORE = { lat: 39.2904, lon: -76.6122 }; // ~22 mi away
const et = (local: string) => fromEasternLocal(local)!.getTime();
const fri11 = (days: ReturnType<typeof buildDays>) => days.find((d) => d.key === "2026-12-11")!;
const labels = (days: ReturnType<typeof buildDays>) => fri11(days).slots.map((s) => s.label);

describe("booking times", () => {
  it("offers every 30 minutes from 10:00 AM to 4:00 PM on an empty day", () => {
    const l = labels(buildDays([], now, { at: BEL_AIR, minutes: 90 }));
    expect(l[0]).toBe("10:00 AM");
    expect(l.at(-1)).toBe("4:00 PM");
    expect(l).toHaveLength(13);
  });

  it("never offers a time inside the notice window, and skips Sundays", () => {
    const days = buildDays([], now, { at: BEL_AIR, minutes: 90 });
    const cutoff = now.getTime() + booking.minNoticeHours * 3600_000;
    for (const d of days) for (const s of d.slots) expect(new Date(s.iso).getTime()).toBeGreaterThan(cutoff);
    expect(days.some((d) => d.label.startsWith("Sun"))).toBe(false);
  });

  it("uses Eastern wall-clock times across daylight saving", () => {
    expect(new Date(fri11(buildDays([], now)).slots[0].iso).getUTCHours()).toBe(15); // 10 AM EST
    const june = buildDays([], new Date("2026-06-01T12:00:00Z"));
    expect(new Date(june[0].slots[0].iso).getUTCHours()).toBe(14); // 10 AM EDT
  });

  it("estimates drive time from distance, and assumes a standard drive when an address is unknown", () => {
    expect(travelMinutes(BEL_AIR, NEAR)).toBe(10);
    expect(travelMinutes(BEL_AIR, BALTIMORE)).toBeGreaterThanOrEqual(60);
    expect(travelMinutes(BEL_AIR, null)).toBe(booking.unknownTravelMinutes);
  });

  it("after a shoot, leaves drive time plus a 30 minute buffer before the next one", () => {
    const appt: Appt = { start: et("2026-12-11T10:00"), end: et("2026-12-11T11:30"), at: BEL_AIR };
    // Nearby: 11:30 + 10 min drive + 30 buffer = 12:10, so 12:30 is the first time.
    const near = labels(buildDays([appt], now, { at: NEAR, minutes: 90 }));
    expect(near[0]).toBe("12:30 PM");
    // Baltimore is farther, so the first time is later.
    const far = labels(buildDays([appt], now, { at: BALTIMORE, minutes: 90 }));
    expect(et(`2026-12-11T${toEasternLocal(fri11(buildDays([appt], now, { at: BALTIMORE, minutes: 90 })).slots[0].iso).slice(11)}`))
      .toBeGreaterThanOrEqual(appt.end + (travelMinutes(BEL_AIR, BALTIMORE) + 30) * 60_000);
    expect(far[0]).not.toBe("12:30 PM");
  });

  it("before a shoot, the new one must end with time to drive there plus the buffer", () => {
    const appt: Appt = { start: et("2026-12-11T14:00"), end: et("2026-12-11T15:30"), at: BEL_AIR };
    // A 90 minute shoot nearby must end by 14:00 - 10 - 30 = 13:20, so the latest start before it is 11:30.
    const l = labels(buildDays([appt], now, { at: NEAR, minutes: 90 }));
    expect(l).toContain("11:30 AM");
    expect(l).not.toContain("12:00 PM");
    expect(fits(et("2026-12-11T12:00"), et("2026-12-11T13:30"), NEAR, [appt])).toBe(false);
  });

  it("longer packages and big homes block more time", () => {
    expect(shootMinutes("Walkthrough")).toBe(90);
    expect(shootMinutes("Walkthrough + Agent + Drone")).toBeGreaterThan(90);
    expect(shootMinutes("Walkthrough", true)).toBe(90 + booking.largeHomeMinutes);
    const appt: Appt = { start: et("2026-12-11T14:00"), end: et("2026-12-11T15:30"), at: BEL_AIR };
    const short = labels(buildDays([appt], now, { at: NEAR, minutes: shootMinutes("Walkthrough") }));
    const long = labels(buildDays([appt], now, { at: NEAR, minutes: shootMinutes("Walkthrough + Agent + Drone") }));
    expect(long.filter((x) => x.endsWith("AM")).length).toBeLessThan(short.filter((x) => x.endsWith("AM")).length);
  });

  it("round-trips admin shoot times in Eastern time", () => {
    const d = fromEasternLocal("2026-12-08T14:30")!;
    expect(d.toISOString()).toBe("2026-12-08T19:30:00.000Z");
    expect(toEasternLocal(d.toISOString())).toBe("2026-12-08T14:30");
  });
});

describe("days off", () => {
  it("never offers Wednesdays (podcast), Saturdays or Sundays", () => {
    const days = buildDays([], now, { at: BEL_AIR, minutes: 90 });
    expect(days.length).toBeGreaterThan(0);
    for (const d of days) expect([0, 3, 6]).not.toContain(new Date(`${d.key}T12:00:00Z`).getUTCDay());
  });
});
