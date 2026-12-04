import { booking } from "@/content/site";

const TZ = "America/New_York";

function tzOffsetMinutes(at: Date) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "shortOffset" }).formatToParts(at);
  const m = parts.find((p) => p.type === "timeZoneName")?.value.match(/GMT([+-]\d+)(?::(\d+))?/);
  return m ? Number(m[1]) * 60 + Math.sign(Number(m[1])) * Number(m[2] ?? 0) : -300;
}

/** A wall-clock time in Eastern time, as a Date. */
export function eastern(y: number, mo: number, d: number, hh: number, mm: number) {
  const guess = new Date(Date.UTC(y, mo, d, hh, mm));
  return new Date(guess.getTime() - tzOffsetMinutes(guess) * 60_000);
}

export type Day = { key: string; label: string; slots: { iso: string; label: string; open: boolean }[] };

export type Busy = { start: string; end: string };
export type LatLon = { lat: number; lon: number };
/** Something already on Drew's day: a booked shoot or a Google Calendar event, with where it is if known. */
export type Appt = { start: number; end: number; at: LatLon | null };

/** Coordinates from a suggestion the client picked, if they look valid (US East Coast-ish). */
export function coordsFrom(lat: unknown, lon: unknown): LatLon | null {
  const a = Number(lat), o = Number(lon);
  return lat != null && lon != null && Number.isFinite(a) && Number.isFinite(o) && a > 24 && a < 50 && o > -100 && o < -65 ? { lat: a, lon: o } : null;
}

/** How long a package blocks the calendar. */
export function shootMinutes(pkg: string, large = false) {
  return (booking.shootMinutes[pkg] ?? booking.defaultShootMinutes) + (large ? booking.largeHomeMinutes : 0);
}

/**
 * Estimated drive time in minutes between two places: straight-line distance, x1.35 for real roads,
 * at about 30 mph average (Maryland suburbs and back roads), plus 5 minutes to park and unload. Rounded up to 5.
 */
export function travelMinutes(a: LatLon | null, b: LatLon | null) {
  if (!a || !b) return booking.unknownTravelMinutes;
  const R = 3958.8, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  const miles = 2 * R * Math.asin(Math.sqrt(h)) * 1.35;
  return Math.ceil((miles / 30 * 60 + 5) / 5) * 5;
}

/** Whether a shoot at `at` from start to end fits around everything else, with drive time and buffer on both sides. */
export function fits(start: number, end: number, at: LatLon | null, appts: Appt[]) {
  const gap = (a: LatLon | null, b: LatLon | null) => (travelMinutes(a, b) + booking.bufferMinutes) * 60_000;
  for (const p of appts) {
    if (p.end <= start) { if (p.end + gap(p.at, at) > start) return false; }
    else if (p.start >= end) { if (end + gap(at, p.at) > p.start) return false; }
    else return false; // overlaps
  }
  return true;
}

const hm = (t: string) => t.split(":").map(Number) as [number, number];

/**
 * Open start times for the next few weeks, every `stepMinutes`, for a shoot of `minutes` at `at`.
 * A time is offered only if the shoot fits around existing shoots and calendar events, including the drive
 * between them and a buffer, and (with a home base) the drive from home for the first shoot of the day.
 */
export function buildDays(appts: Appt[], now = new Date(), opts: { at?: LatLon | null; minutes?: number } = {}): Day[] {
  const at = opts.at ?? null, minutes = opts.minutes ?? booking.defaultShootMinutes;
  const cutoff = now.getTime() + booking.minNoticeHours * 3600_000;
  const dayFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", month: "short", day: "numeric" });
  const timeFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  const [fh, fm] = hm(booking.firstStart), [lh, lm] = hm(booking.lastStart), [hh0, hm0] = hm(booking.leaveHome);
  const out: Day[] = [];
  for (let i = 0; i <= booking.daysAhead; i++) {
    const day = new Date(now.getTime() + i * 86400_000);
    const [y, m, d] = ymd.format(day).split("-").map(Number);
    const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (!booking.workDays.includes(wd)) continue;
    const first = eastern(y, m - 1, d, fh, fm).getTime(), last = eastern(y, m - 1, d, lh, lm).getTime();
    const leave = eastern(y, m - 1, d, hh0, hm0).getTime();
    const slots: Day["slots"] = [];
    for (let s = first; s <= last; s += booking.stepMinutes * 60_000) {
      const e = s + minutes * 60_000;
      if (s <= cutoff || !fits(s, e, at, appts)) continue;
      // First shoot of the day: leave time to drive there from home.
      if (booking.home && !appts.some((p) => p.end <= s && p.end > leave - 3 * 3600_000) && leave + travelMinutes(booking.home, at) * 60_000 > s) continue;
      slots.push({ iso: new Date(s).toISOString(), label: timeFmt.format(new Date(s)), open: true });
    }
    if (slots.length) out.push({ key: `${y}-${m}-${d}`, label: dayFmt.format(eastern(y, m - 1, d, 12, 0)), slots });
  }
  return out;
}

/** Back-compat: whether a 2-hour shoot at `start` overlaps any busy block. */
export function overlaps(start: Date, busy: Busy[], minutes = booking.defaultShootMinutes) {
  const s = start.getTime(), e = s + minutes * 60_000;
  return busy.some((b) => new Date(b.start).getTime() < e && new Date(b.end).getTime() > s);
}

/** "YYYY-MM-DDTHH:mm" in Eastern time, for datetime-local inputs. */
export function toEasternLocal(iso: string | null) {
  if (!iso) return "";
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
  const g = (t: string) => f.find((x) => x.type === t)?.value ?? "00";
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour")}:${g("minute")}`;
}

export function fromEasternLocal(v: string) {
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  return m ? eastern(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null;
}
