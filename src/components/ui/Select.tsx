"use client";
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

export type Opt = { value: string; label?: string; hint?: string };
export type OptGroup = { group: string; options: Opt[] };

/**
 * Avora dropdown: replaces the browser's grey native select with a branded list.
 * Works in forms (hidden input carries the value), with a <label htmlFor={id}>, and with the keyboard.
 */
export function Select({ id, name, value, onChange, options, label, placeholder = "Choose…", className = "", size = "md", capitalize = false }: {
  id?: string; name?: string; value: string; onChange: (v: string) => void; options: (Opt | OptGroup)[];
  label?: string; placeholder?: string; className?: string; size?: "sm" | "md" | "lg"; capitalize?: boolean;
}) {
  const auto = useId();
  const btnId = id ?? `sel-${auto}`;
  const listId = `${btnId}-list`;
  const [open, setOpen] = useState(false);
  const flat = options.flatMap((o) => ("group" in o ? o.options : [o]));
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const current = flat.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  useEffect(() => { if (open) setActive(Math.max(0, flat.findIndex((o) => o.value === value))); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open && active >= 0) document.getElementById(`${btnId}-o${active}`)?.scrollIntoView({ block: "nearest" }); }, [open, active, btnId]);

  const pick = (o: Opt) => { onChange(o.value); setOpen(false); };
  const pad = size === "sm" ? "px-3 py-2 text-sm" : size === "lg" ? "px-4 py-3.5 text-base" : "px-3 py-2.5 text-sm";
  let i = -1;
  const row = (o: Opt) => {
    i += 1;
    const n = i;
    const sel = o.value === value;
    return (
      <li key={o.value} id={`${btnId}-o${n}`} role="option" aria-selected={sel} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(o)} onMouseEnter={() => setActive(n)}
        className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-2.5 text-sm ${n === active ? "bg-ivory/10" : ""} ${capitalize ? "capitalize" : ""}`}>
        <span className="min-w-0"><span className={`block truncate ${sel ? "font-semibold text-ivory" : "text-ivory/85"}`}>{o.label ?? o.value}</span>{o.hint && <span className="block truncate text-xs text-mist">{o.hint}</span>}</span>
        {sel && <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>}
      </li>
    );
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      {name && <input type="hidden" name={name} value={value} />}
      <button type="button" id={btnId} role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} aria-label={label}
        aria-activedescendant={open && active >= 0 ? `${btnId}-o${active}` : undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); if (!open) { setOpen(true); return; } setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length); }
          if ((e.key === "Enter" || e.key === " ") && open && active >= 0) { e.preventDefault(); pick(flat[active]); }
          if (e.key === "Escape") setOpen(false);
          if (e.key.length === 1 && /\S/.test(e.key) && !e.metaKey && !e.ctrlKey) {
            const k = flat.findIndex((o) => (o.label ?? o.value).toLowerCase().startsWith(e.key.toLowerCase()));
            if (k >= 0) { if (open) setActive(k); else onChange(flat[k].value); }
          }
        }}
        className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-ink text-left outline-none transition-colors ${open ? "border-silver" : "border-line hover:border-zinc-600"} focus-visible:border-silver ${pad}`}>
        <span className={`truncate ${current ? "" : "text-mist"} ${capitalize ? "capitalize" : ""}`}>{current ? current.label ?? current.value : placeholder}</span>
        <motion.svg animate={{ rotate: open ? 180 : 0 }} viewBox="0 0 24 24" className="size-4 shrink-0 text-mist" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 9 6 6 6-6" /></motion.svg>
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul id={listId} role="listbox" aria-labelledby={btnId}
            initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.14 }}
            className="absolute left-0 top-full z-50 mt-2 max-h-72 min-w-full overflow-y-auto rounded-2xl border border-line bg-coal/95 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-xl">
            {options.map((o) => ("group" in o ? (
              <li key={o.group} role="presentation" className="pb-1">
                <p className="px-3 pb-1 pt-2 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-mist">{o.group}</p>
                <ul role="group" aria-label={o.group}>{o.options.map(row)}</ul>
              </li>
            ) : row(o)))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
