"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { Suggestion } from "@/app/api/address/route";

// Suggestions already fetched this visit, so backspacing and retyping shows them at once.
const seen = new Map<string, Suggestion[]>();

const field = "w-full rounded-xl border border-line bg-coal px-4 py-3.5 text-base outline-none transition-colors focus:border-silver";

/** Address box with suggestions as you type. Picking one also gives exact coordinates for drive-time math. */
export function AddressInput({ label, value, onChange, onPick }: { label: string; value: string; onChange: (v: string) => void; onPick: (s: Suggestion | null) => void }) {
  const [list, setList] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [busy, setBusy] = useState(false);
  const warmed = useRef(false);
  const picked = useRef("");
  const id = useId();

  // Suggestions start from the first character typed (a house number is enough), with a short pause so fast typing sends fewer lookups.
  useEffect(() => {
    const q = value.trim();
    if (!q || q === picked.current) { setList([]); setOpen(false); return; }
    const hit = seen.get(q.toLowerCase());
    let live = true;
    const t = setTimeout(async () => {
      if (hit) { setList(hit); setActive(-1); setOpen(hit.length > 0); return; }
      setBusy(true);
      try {
        const r = await fetch(`/api/address?q=${encodeURIComponent(q)}`);
        const j = (await r.json()) as Suggestion[];
        seen.set(q.toLowerCase(), j);
        if (live) { setList(j); setActive(-1); setOpen(j.length > 0); }
      } catch { /* typing still works without suggestions */ }
      finally { if (live) setBusy(false); }
    }, hit ? 0 : 120);
    return () => { live = false; clearTimeout(t); setBusy(false); };
  }, [value]);

  const pick = (s: Suggestion) => { picked.current = s.label; onChange(s.label); onPick(s); setOpen(false); setList([]); };

  return (
    <div className="relative">
      <label htmlFor="address" className="mb-2 block text-sm text-mist">{label}</label>
      <input id="address" name="address" required autoComplete="off" value={value} placeholder="Start typing the street address"
        role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        onChange={(e) => { onChange(e.target.value); onPick(null); }}
        onFocus={() => {
          // Wake the server up while they start typing, so the first suggestions come back quickly.
          if (!warmed.current) { warmed.current = true; fetch("/api/address?q=").catch(() => {}); }
          if (list.length) setOpen(true);
        }} onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (!open || !list.length) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % list.length); }
          if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? list.length - 1 : a - 1)); }
          if (e.key === "Enter" && active >= 0) { e.preventDefault(); pick(list[active]); }
          if (e.key === "Escape") setOpen(false);
        }}
        className={field} />
      {busy && <span aria-hidden className="pointer-events-none absolute right-4 top-[2.85rem] h-4 w-4 animate-spin rounded-full border-2 border-mist/40 border-t-ivory" />}
      {open && (
        <ul id={`${id}-list`} role="listbox" className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-line bg-coal/95 shadow-2xl backdrop-blur-md">
          {list.map((s, i) => (
            <li key={s.label} id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); pick(s); }} onMouseEnter={() => setActive(i)}
              className={`cursor-pointer px-4 py-3 text-sm ${i === active ? "bg-line text-ivory" : "text-ivory/85"}`}>{s.label}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
