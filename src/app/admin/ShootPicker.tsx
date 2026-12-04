"use client";
import { useEffect, useMemo, useState } from "react";
import { Select } from "@/components/ui/Select";
import type { Day } from "@/lib/slots";
import { bookableNames } from "@/content/site";

const TZ = "America/New_York";
const ymd = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const dayLabel = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
const times = Array.from({ length: 23 }, (_, i) => { const m = 7 * 60 + i * 30; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; }); // 7:00 AM to 6:00 PM
const timeLabel = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

/** Day + time dropdowns for moving a shoot. Saving the row moves the Google Calendar event too. */
export function ShootPicker({ id, current, address, pkg, large, onPick }: { id: string; current: string; address: string; pkg: string; large: boolean; onPick: () => void }) {
  const [day, setDay] = useState(current.slice(0, 10));
  const [time, setTime] = useState(current.slice(11, 16));
  const [open, setOpen] = useState<Day[]>([]);
  useEffect(() => {
    if (!bookableNames.includes(pkg)) return;
    const ctl = new AbortController();
    fetch(`/api/slots?${new URLSearchParams({ address, package: pkg, large: large ? "1" : "0" })}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : null)).then((j) => j?.days && setOpen(j.days)).catch(() => {});
    return () => ctl.abort();
  }, [address, pkg, large]);

  const openOn = (key: string) => open.find((d) => d.key === key)?.slots.filter((s) => s.open) ?? [];
  const days = useMemo(() => {
    const out: string[] = [];
    const t = new Date();
    for (let i = 0; i < 60; i++) out.push(ymd(new Date(t.getTime() + i * 86400_000)));
    if (current && !out.includes(current.slice(0, 10))) out.unshift(current.slice(0, 10));
    return out;
  }, [current]);
  const openTimes = new Set(openOn(day).map((s) => s.label.replace(/\s/g, " ")));

  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-[1.3fr_1fr] gap-2">
        <Select id={`${id}-day`} label="Shoot day" value={day} placeholder="Day" onChange={(v) => { setDay(v); onPick(); }}
          options={days.map((k) => { const n = openOn(k).length; return { value: k, label: dayLabel(k), hint: k === current.slice(0, 10) ? "current" : n ? `${n} open` : undefined }; })} />
        <Select id={`${id}-time`} label="Shoot time" value={time} placeholder="Time" onChange={(v) => { setTime(v); onPick(); }}
          options={times.map((t) => ({ value: t, label: timeLabel(t), hint: openTimes.has(timeLabel(t)) ? "open" : undefined }))} />
      </div>
      <input type="hidden" name="shoot_at" value={day && time ? `${day}T${time}` : ""} />
      {day && (
        <a href={`https://calendar.google.com/calendar/r/day/${day.replace(/-/g, "/")}`} target="_blank" rel="noreferrer" className="text-xs text-mist underline underline-offset-4 hover:text-ivory">
          See {dayLabel(day)} in Google Calendar ↗
        </a>
      )}
    </div>
  );
}
