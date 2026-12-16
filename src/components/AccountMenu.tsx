"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { signOut } from "@/app/portal/actions";

export type Me = { name: string | null; email: string; isAdmin: boolean } | null;

/** Who is signed in. Re-checked on every page change so signing in or out shows up right away. */
export function useMe() {
  const path = usePathname();
  const [me, setMe] = useState<Me | undefined>(undefined);
  useEffect(() => {
    let live = true;
    // If the check is slow (e.g. the database is down), show "Client login" anyway after 2.5 seconds.
    const t = setTimeout(() => live && setMe((m) => (m === undefined ? null : m)), 2500);
    fetch("/api/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((m) => live && setMe(m)).catch(() => live && setMe(null)).finally(() => clearTimeout(t));
    return () => { live = false; clearTimeout(t); };
  }, [path]);
  return me;
}

const PersonIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="8.5" r="3.75" /><path d="M4.75 20c1.2-3.6 4-5.4 7.25-5.4s6.05 1.8 7.25 5.4" />
  </svg>
);

export function AccountMenu({ me }: { me: NonNullable<Me> }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label="Account"
        className="press grid h-10 w-10 place-items-center rounded-full border border-ivory/30 bg-coal text-sm font-semibold transition-colors hover:border-ivory"><PersonIcon /></button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.97 }} transition={{ duration: 0.16 }}
            className="absolute right-0 top-12 w-64 origin-top-right overflow-hidden rounded-2xl border border-line bg-coal/95 p-2 shadow-2xl backdrop-blur-md">
            <div className="px-3 py-2">
              {me.name && <p className="truncate text-sm font-semibold">{me.name}</p>}
              <p className="truncate text-xs text-mist">{me.email}</p>
            </div>
            <div className="my-1 h-px bg-line" />
            <Link role="menuitem" href="/portal" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-line">My projects</Link>
            {me.isAdmin && <Link role="menuitem" href="/admin" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-line">Admin</Link>}
            <form action={signOut}><button role="menuitem" className="w-full rounded-xl px-3 py-2 text-left text-sm text-mist hover:bg-line hover:text-ivory">Sign out</button></form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
