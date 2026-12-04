"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Day } from "@/lib/slots";

const ease = [0.2, 0.7, 0.2, 1] as const;
const WEEK = ["S", "M", "T", "W", "T", "F", "S"];
const monthName = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const dateOf = (key: string) => { const [y, m, d] = key.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const longDay = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

// Month calendar: open days are bright and tappable, the rest are dimmed. Times appear underneath as big buttons.
export function DatePicker({ days, day, slot, onDay, onSlot }: { days: Day[]; day: string; slot: string; onDay: (k: string) => void; onSlot: (iso: string) => void }) {
  const byKey = useMemo(() => new Map(days.map((d) => [d.key, d])), [days]);
  const months = useMemo(() => {
    const seen: { y: number; m: number }[] = [];
    for (const d of days) { const [y, m] = d.key.split("-").map(Number); if (!seen.some((s) => s.y === y && s.m === m)) seen.push({ y, m }); }
    return seen;
  }, [days]);
  const [mi, setMi] = useState(() => Math.max(0, months.findIndex((s) => day.startsWith(`${s.y}-${s.m}-`))));
  const month = months[mi];
  const current = byKey.get(day);
  const chosen = current?.slots.find((s) => s.iso === slot);

  if (!month) return null;
  const first = new Date(Date.UTC(month.y, month.m - 1, 1));
  const daysIn = new Date(Date.UTC(month.y, month.m, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(first.getUTCDay()).fill(null), ...Array.from({ length: daysIn }, (_, i) => i + 1)];

  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="rounded-2xl border border-line bg-coal p-4 md:p-6">
        <div className="mb-4 flex items-center justify-between">
          <button type="button" aria-label="Previous month" disabled={mi === 0} onClick={() => setMi(mi - 1)} className="grid h-9 w-9 place-items-center rounded-full border border-line text-mist transition-colors hover:border-ivory hover:text-ivory disabled:invisible">‹</button>
          <AnimatePresence mode="wait">
            <motion.p key={mi} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} className="font-semibold">{monthName.format(first)}</motion.p>
          </AnimatePresence>
          <button type="button" aria-label="Next month" disabled={mi >= months.length - 1} onClick={() => setMi(mi + 1)} className="grid h-9 w-9 place-items-center rounded-full border border-line text-mist transition-colors hover:border-ivory hover:text-ivory disabled:invisible">›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-mist">{WEEK.map((w, i) => <span key={i} className="py-1">{w}</span>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((n, i) => {
            if (n === null) return <span key={`b${i}`} />;
            const key = `${month.y}-${month.m}-${n}`;
            const d = byKey.get(key);
            const open = d?.slots.filter((s) => s.open).length ?? 0;
            const selected = key === day;
            return (
              <button key={key} type="button" disabled={!open} onClick={() => onDay(key)}
                aria-label={`${longDay.format(new Date(Date.UTC(month.y, month.m - 1, n)))}${open ? `, ${open} times open` : ", unavailable"}`} aria-pressed={selected}
                className={`relative aspect-square rounded-xl text-sm transition-colors ${open ? "font-semibold text-ivory hover:bg-line" : "cursor-default text-mist/30"}`}>
                {selected && <motion.span layoutId="day-pick" className="absolute inset-0 rounded-xl bg-ivory" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span className={`relative ${selected ? "text-ink" : ""}`}>{n}</span>
                {open > 0 && <span className={`absolute bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${selected ? "bg-ink" : "bg-ivory/60"}`} />}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <AnimatePresence mode="wait">
          <motion.div key={day} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.25, ease }}>
            <p className="text-sm text-mist">{current ? longDay.format(dateOf(current.key)) : "Pick a day"}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {current?.slots.map((s, i) => (
                <motion.button key={s.iso} type="button" disabled={!s.open} onClick={() => onSlot(s.iso)} aria-pressed={slot === s.iso}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.3, ease }}
                  className={`press relative rounded-xl border px-4 py-4 text-base transition-colors disabled:cursor-not-allowed disabled:border-line/40 disabled:text-mist/40 ${slot === s.iso ? "border-ivory text-ink" : "border-line hover:border-ivory"}`}>
                  {slot === s.iso && <motion.span layoutId="slot-pick" className="absolute inset-0 rounded-xl bg-ivory" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                  <span className="relative">{s.label}</span>
                  {!s.open && <span className="relative mt-0.5 block text-[11px]">Unavailable</span>}
                </motion.button>
              ))}
            </div>
            <AnimatePresence>
              {chosen && (
                <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 rounded-xl border border-ivory/30 px-4 py-3 text-sm">
                  ✓ {current && longDay.format(dateOf(current.key))} at {chosen.label}
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
