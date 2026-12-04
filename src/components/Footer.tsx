import Link from "next/link";
import { brand } from "@/content/site";
import { Logo } from "./Header";

export function Footer() {
  return (
    <footer className="border-t border-line bg-ink">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-4 md:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3"><Logo /><span className="font-[family-name:var(--font-display)] text-base font-black italic tracking-[0.08em]">AVORA MEDIA</span></div>
          <p className="mt-5 max-w-sm text-mist">Visuals that convert. House tours, brand content and monthly content for agents and businesses. {brand.serviceArea}</p>
        </div>
        <div>
          <p className="eyebrow">Site</p>
          <ul className="mt-4 space-y-2 text-mist">
            <li><Link href="/#work" className="hover:text-ivory">Work</Link></li>
            <li><Link href="/#services" className="hover:text-ivory">Pricing</Link></li>
            <li><Link href="/book" className="hover:text-ivory">Book a shoot</Link></li>
            <li><Link href="/portal" className="hover:text-ivory">Client login</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow">Contact</p>
          <ul className="mt-4 space-y-2 text-mist">
            <li><a href={`mailto:${brand.email}`} className="hover:text-ivory">{brand.email}</a></li>
            <li><a href={brand.instagram} className="hover:text-ivory" target="_blank" rel="noreferrer">Instagram</a></li>
            <li><a href={brand.tiktok} className="hover:text-ivory" target="_blank" rel="noreferrer">TikTok</a></li>
            <li><a href={brand.facebook} className="hover:text-ivory" target="_blank" rel="noreferrer">Facebook</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-6 text-center text-xs text-mist">© 2026 Avora Media. All rights reserved.</div>
    </footer>
  );
}
