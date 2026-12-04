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

/** True if a shoot starting at `start` would overlap any busy block. */
export function overlaps(start: Date, busy: Busy[], minutes = booking.shootMinutes) {
  const a = start.getTime(), b = a + minutes * 60_000;
  return busy.some((x) => new Date(x.start).getTime() < b && new Date(x.end).getTime() > a);
}

export function buildDays(busy: Busy[], now = new Date()): Day[] {
  const cutoff = now.getTime() + booking.minNoticeHours * 3600_000;
  const dayFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", month: "short", day: "numeric" });
  const timeFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  const out: Day[] = [];
  for (let i = 0; i <= booking.daysAhead; i++) {
    const at = new Date(now.getTime() + i * 86400_000);
    const [y, m, d] = ymd.format(at).split("-").map(Number);
    const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (!booking.workDays.includes(wd)) continue;
    const slots = booking.startTimes.map((t) => {
      const [hh, mm] = t.split(":").map(Number);
      const when = eastern(y, m - 1, d, hh, mm);
      return { iso: when.toISOString(), label: timeFmt.format(when), open: when.getTime() > cutoff && !overlaps(when, busy) };
    });
    if (slots.some((s) => s.open)) out.push({ key: `${y}-${m}-${d}`, label: dayFmt.format(eastern(y, m - 1, d, 12, 0)), slots });
  }
  return out;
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
