"use client";
import Link from "next/link";
import { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";
import { HeroTitle, MagnetLink } from "@/components/Effects";

// Full-bleed reel that slowly pushes in and dims as you scroll away, with the headline drifting up.
export function Hero({ reel, light, poster }: { reel: string; light: string; poster: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 1.18]);
  const dim = useTransform(scrollYProgress, [0, 0.9], [0.35, 0.9]);
  const y = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -140]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <section ref={ref} className="relative flex min-h-[100svh] items-end overflow-hidden">
      <motion.video autoPlay muted loop playsInline preload="auto" poster={poster} style={{ scale }} className="absolute inset-0 h-full w-full object-cover"
        onError={(e) => { const v = e.currentTarget; if (!v.dataset.fallback) { v.dataset.fallback = "1"; v.src = reel; v.play().catch(() => {}); } }}>
        <source src={light} type="video/mp4" />
      </motion.video>
      <motion.div style={{ opacity: dim }} className="absolute inset-0 bg-ink" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/30" />
      <motion.div style={{ y, opacity: fade }} className="relative mx-auto w-full max-w-7xl px-5 pb-16 md:px-8 md:pb-24">
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1 }} className="eyebrow">House tours · Social reels · Monthly content</motion.p>
        <h1 className="display mt-5 max-w-5xl text-[16vw] md:text-[9.5rem]"><HeroTitle /></h1>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.9, ease: [0.2, 0.7, 0.2, 1] }} className="mt-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <p className="max-w-md text-lg text-ivory/80">Cinematic house tours and scroll-stopping reels for agents and businesses. Book online and get every file in your own Avora portal.</p>
          <div className="flex gap-3">
            <MagnetLink><Link href="/book" className="press shine inline-block rounded-full bg-ivory px-7 py-4 text-sm font-medium text-ink">Book a shoot</Link></MagnetLink>
            <Link href="#work" className="press rounded-full border border-ivory/30 px-7 py-4 text-sm backdrop-blur-sm hover:border-ivory">See the work</Link>
          </div>
        </motion.div>
      </motion.div>
      <motion.div style={{ opacity: fade }} className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 md:block" aria-hidden>
        <div className="flex h-10 w-6 justify-center rounded-full border border-ivory/40 pt-2"><span className="h-2 w-px animate-bounce bg-ivory" /></div>
      </motion.div>
    </section>
  );
}
