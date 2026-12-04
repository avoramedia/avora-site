"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AccountMenu, useMe } from "./AccountMenu";
import { signOut } from "@/app/portal/actions";

const nav = [
  { href: "/#work", label: "Work" },
  { href: "/#services", label: "Services" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#process", label: "Process" },
  { href: "/#faq", label: "FAQ" },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const me = useMe();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${scrolled || open ? "bg-ink/85 backdrop-blur-md border-b border-line" : "bg-transparent"}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:h-20 md:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="Avora Media home">
          <Logo />
          <span className="font-[family-name:var(--font-display)] text-[0.95rem] font-black italic tracking-[0.08em]">AVORA MEDIA</span>
        </Link>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="text-sm text-mist transition-colors hover:text-ivory">{n.label}</Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {me ? null : <Link href="/portal" className={`rounded-full px-4 py-2 text-sm text-ivory/90 transition-opacity hover:text-ivory ${me === undefined ? "opacity-0" : ""}`}>Client login</Link>}
          <Link href="/book" className="press shine rounded-full bg-ivory px-5 py-2.5 text-sm font-medium text-ink">Book a shoot</Link>
          {me && <AccountMenu me={me} />}
        </div>
        <button className="md:hidden p-2" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">
          <span className="block h-px w-6 bg-ivory" /><span className="mt-2 block h-px w-6 bg-ivory" />
        </button>
      </div>
      {open && (
        <div className="border-t border-line px-5 pb-6 md:hidden">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="block py-3 text-lg">{n.label}</Link>
          ))}
          {me && (
            <div className="mt-2 border-t border-line pt-3">
              <p className="truncate text-sm text-mist">Signed in as {me.email}</p>
              {me.isAdmin && <Link href="/admin" onClick={() => setOpen(false)} className="block py-3 text-lg">Admin</Link>}
              <form action={signOut}><button className="py-3 text-lg text-mist">Sign out</button></form>
            </div>
          )}
          <div className="mt-4 flex gap-3">
            <Link href="/portal" onClick={() => setOpen(false)} className="flex-1 rounded-full border border-line py-3 text-center">{me ? "My projects" : "Client login"}</Link>
            <Link href="/book" onClick={() => setOpen(false)} className="flex-1 rounded-full bg-ivory py-3 text-center text-ink">Book a shoot</Link>
          </div>
        </div>
      )}
    </header>
  );
}

export function Logo({ size = 28, framed = true }: { size?: number; framed?: boolean }) {
  // Avora "A" mark, traced from the brand logo: open apex, no crossbar, notch on the inner left leg.
  const mark = "M454 275 L547 275 L758 688 L649 688 L500 395 L413 535 L464 535 L369 688 L242 688 Z";
  return (
    <svg width={size} height={size} viewBox={framed ? "180 210 640 540" : "230 265 540 435"} aria-hidden="true" className={framed ? "rounded-md bg-ink ring-1 ring-line" : ""}>
      <path d={mark} fill="currentColor" />
    </svg>
  );
}
