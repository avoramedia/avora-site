"use client";
// Thin wrappers around the React Bits pieces, tuned for Avora: subtle, and only running when on screen.
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import BlurText from "./reactbits/BlurText";
import Magnet from "./reactbits/Magnet";

const LiquidChrome = dynamic(() => import("./reactbits/LiquidChrome"), { ssr: false });

export function HeroTitle() {
  return (
    <>
      <BlurText text="VISUALS THAT" animateBy="words" direction="bottom" delay={110} stepDuration={0.45} className="gap-x-[0.25em]" />
      <BlurText text="CONVERT." animateBy="letters" direction="bottom" delay={45} stepDuration={0.45} className="chrome-words italic" />
    </>
  );
}

export function MagnetLink({ children }: { children: React.ReactNode }) {
  return <Magnet padding={60} magnetStrength={4} maxOffset={14}>{children}</Magnet>;
}

/** Liquid chrome surface, mounted only while its section is near the viewport (saves battery on phones). */
export function ChromeBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} aria-hidden className="absolute inset-0">
      {on && <LiquidChrome color="#8a8d93" speed={0.12} amplitude={0.25} exposure={0.55} roughness={0.35} interactive className="h-full w-full" />}
      <div className="absolute inset-0 bg-gradient-to-b from-ink via-ink/55 to-ink" />
    </div>
  );
}
