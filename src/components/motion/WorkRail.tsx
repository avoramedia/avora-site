"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform, useReducedMotion } from "motion/react";

export type WorkItem = { title: string; subtitle: string; tag: string; video: string };

/**
 * Vertical (9:16) films. On desktop the section pins and scrolling moves the row sideways;
 * on phones it's a swipeable row. Tap/click opens a full-screen player with sound.
 */
export function WorkRail({ items }: { items: WorkItem[] }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0.05, 0.95], [0, -distance]);

  useEffect(() => {
    const measure = () => {
      const t = track.current;
      if (!t) return;
      const desktop = window.matchMedia("(min-width: 768px)").matches && !reduce;
      setDistance(desktop ? Math.max(0, t.scrollWidth - window.innerWidth + 64) : 0);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [reduce, items.length]);

  const pinned = distance > 0;

  return (
    <>
      <section id="work" ref={section} style={{ height: pinned ? `calc(100vh + ${distance}px)` : undefined }} className="relative">
        <div className={pinned ? "sticky top-0 flex h-screen flex-col justify-center overflow-hidden" : "py-24"}>
          <div className="mx-auto mb-10 flex w-full max-w-7xl flex-col justify-between gap-6 px-5 md:flex-row md:items-end md:px-8">
            <div>
              <p className="eyebrow">Selected work</p>
              <h2 className="display mt-4 text-5xl md:text-7xl">Recent <em>work.</em></h2>
            </div>
            <p className="max-w-sm text-mist">Built vertical, for the feed. {pinned ? "Keep scrolling" : "Swipe"} to see more, tap any film to watch with sound.</p>
          </div>
          <motion.div
            ref={track}
            style={pinned ? { x } : undefined}
            className={`flex gap-4 px-5 md:gap-6 md:px-8 ${pinned ? "w-max" : "snap-x snap-mandatory overflow-x-auto pb-4 [scrollbar-width:none]"}`}
          >
            {items.map((it, i) => (
              <Card key={it.title} item={it} index={i} onOpen={() => setOpen(i)} />
            ))}
          </motion.div>
        </div>
      </section>
      <AnimatePresence>{open !== null && <Player items={items} index={open} setIndex={setOpen} />}</AnimatePresence>
    </>
  );
}

function Card({ item, index, onOpen }: { item: WorkItem; index: number; onOpen: () => void }) {
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? el.play().catch(() => {}) : el.pause()), { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      data-cursor="Play"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px -10% 0px 0px" }}
      transition={{ duration: 0.8, delay: (index % 4) * 0.08, ease: [0.2, 0.7, 0.2, 1] }}
      whileTap={{ scale: 0.97 }}
      className="group relative w-[72vw] shrink-0 snap-center text-left sm:w-[46vw] md:w-[min(22vw,calc((100svh-320px)*0.5625))] md:min-w-[220px]"
      aria-label={`Play ${item.title}`}
    >
      <div className="relative aspect-[9/16] overflow-hidden rounded-[1.4rem] bg-coal ring-1 ring-line transition-[box-shadow] duration-500 group-hover:ring-ivory/40">
        <video ref={v} src={`${item.video}#t=0.5`} muted loop playsInline preload="metadata" className="h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-silver">{item.tag}</p>
          <h3 className="mt-1 text-lg font-semibold leading-tight">{item.title}</h3>
          {item.subtitle && <p className="text-sm text-ivory/70">{item.subtitle}</p>}
        </div>
        <span className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-ink/50 text-xs backdrop-blur transition-transform duration-500 group-hover:scale-110" aria-hidden>▶</span>
      </div>
    </motion.button>
  );
}

function Player({ items, index, setIndex }: { items: WorkItem[]; index: number; setIndex: (i: number | null) => void }) {
  const it = items[index];
  useEffect(() => {
    const lenis = (window as unknown as { lenis?: { stop: () => void; start: () => void } }).lenis;
    lenis?.stop();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIndex(null);
      if (e.key === "ArrowRight") setIndex((index + 1) % items.length);
      if (e.key === "ArrowLeft") setIndex((index - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); lenis?.start(); };
  }, [index, items.length, setIndex]);
  return (
    <motion.div role="dialog" aria-modal="true" aria-label={it.title}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/95 backdrop-blur-xl" onClick={() => setIndex(null)}>
      <motion.div key={it.video} initial={{ opacity: 0, scale: 0.94, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
        className="relative h-[86svh] max-h-[900px] aspect-[9/16] max-w-[92vw]" onClick={(e) => e.stopPropagation()}>
        <video src={it.video} autoPlay controls playsInline className="h-full w-full rounded-[1.4rem] bg-black object-contain" />
        <div className="mt-3 flex items-center justify-between text-sm"><span className="font-semibold">{it.title}</span><span className="text-mist">{index + 1} / {items.length}</span></div>
      </motion.div>
      <button onClick={(e) => { e.stopPropagation(); setIndex((index - 1 + items.length) % items.length); }} className="press absolute left-3 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full border border-line bg-ink/60 md:left-8" aria-label="Previous film">←</button>
      <button onClick={(e) => { e.stopPropagation(); setIndex((index + 1) % items.length); }} className="press absolute right-3 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full border border-line bg-ink/60 md:right-8" aria-label="Next film">→</button>
      <button onClick={() => setIndex(null)} className="press absolute right-4 top-4 rounded-full border border-line bg-ink/60 px-4 py-2 text-sm" aria-label="Close">Close</button>
    </motion.div>
  );
}
