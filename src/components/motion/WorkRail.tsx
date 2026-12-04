"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

export type WorkItem = { title: string; subtitle: string; tag: string; video: string; full: string; loop: string; poster: string };

/**
 * Vertical (9:16) films in a full-screen row. Arrows on the left and right edges (or a swipe) move it sideways;
 * page scrolling just scrolls the page.
 * Each film loops silently; the sound button plays it from the start with audio.
 */
export function WorkRail({ items }: { items: WorkItem[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [sound, setSound] = useState<number | null>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const reduce = useReducedMotion();

  useEffect(() => {
    const t = track.current;
    if (!t) return;
    const update = () => setEdge({ start: t.scrollLeft < 8, end: t.scrollLeft + t.clientWidth > t.scrollWidth - 8 });
    update();
    t.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { t.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [items.length]);

  const go = (dir: 1 | -1) => {
    const t = track.current;
    if (!t) return;
    const card = t.querySelector("article");
    const step = card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(t).columnGap || "16") : t.clientWidth * 0.8;
    const per = Math.max(1, Math.floor(t.clientWidth / step));
    t.scrollBy({ left: dir * step * per, behavior: reduce ? "auto" : "smooth" });
  };

  const edgeBtn = "press absolute top-1/2 z-10 hidden h-14 w-14 -translate-y-1/2 place-items-center rounded-full border border-ivory/25 bg-ink/60 text-xl backdrop-blur-md transition-[opacity,border-color] hover:border-ivory disabled:pointer-events-none disabled:opacity-0 md:grid";

  // Same full-screen look as before; the row moves with the edge arrows (or swipe), never with page scroll.
  return (
    <section id="work" className="relative">
      <div className="flex min-h-screen flex-col justify-center overflow-hidden py-24">
        <div className="mx-auto mb-10 flex w-full max-w-7xl flex-col justify-between gap-6 px-5 md:flex-row md:items-end md:px-8">
          <div>
            <p className="eyebrow">Selected work</p>
            <h2 className="display mt-4 text-5xl md:text-7xl">Recent <em>work.</em></h2>
          </div>
          <p className="max-w-sm text-mist">Built vertical, for the feed. Use the arrows to see more, and tap the sound button on any film to listen.</p>
        </div>
        <div className="relative">
          <div ref={track} className="flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] md:gap-6 md:scroll-px-8 md:px-8 [&::-webkit-scrollbar]:hidden">
            {items.map((it, i) => (
              <Card key={it.title} item={it} index={i} withSound={sound === i} onSound={(on) => setSound(on ? i : null)} />
            ))}
          </div>
          <div aria-hidden className={`pointer-events-none absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-ink to-transparent transition-opacity md:block ${edge.start ? "opacity-0" : ""}`} />
          <div aria-hidden className={`pointer-events-none absolute inset-y-0 right-0 hidden w-24 bg-gradient-to-l from-ink to-transparent transition-opacity md:block ${edge.end ? "opacity-0" : ""}`} />
          <button type="button" aria-label="Previous films" onClick={() => go(-1)} disabled={edge.start} className={`${edgeBtn} left-4 md:left-6`}>←</button>
          <button type="button" aria-label="More films" onClick={() => go(1)} disabled={edge.end} className={`${edgeBtn} right-4 md:right-6`}>→</button>
        </div>
        <div className="mt-6 flex justify-center gap-3 md:hidden">
          <button type="button" aria-label="Previous films" onClick={() => go(-1)} disabled={edge.start} className="press grid h-12 w-12 place-items-center rounded-full border border-line bg-coal text-xl disabled:opacity-30">←</button>
          <button type="button" aria-label="More films" onClick={() => go(1)} disabled={edge.end} className="press grid h-12 w-12 place-items-center rounded-full border border-line bg-coal text-xl disabled:opacity-30">→</button>
        </div>
      </div>
    </section>
  );
}

function Card({ item, index, withSound, onSound }: { item: WorkItem; index: number; withSound: boolean; onSound: (on: boolean) => void }) {
  const v = useRef<HTMLVideoElement>(null);
  const visible = useRef(false);

  const soundRef = useRef(withSound);
  const onSoundRef = useRef(onSound);
  soundRef.current = withSound;
  onSoundRef.current = onSound;

  // Muted preview loop while on screen; pause (and drop the sound) only once it has fully left the screen.
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    let away = 0;
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
      window.clearTimeout(away);
      if (e.isIntersecting) { el.play().catch(() => {}); return; }
      // Ignore brief exits (fast flicks, scroll settling); act once it has stayed off screen.
      away = window.setTimeout(() => {
        if (visible.current) return;
        el.pause();
        if (soundRef.current) onSoundRef.current(false);
      }, 400);
    }, { threshold: 0 });
    io.observe(el);
    return () => { io.disconnect(); window.clearTimeout(away); };
  }, []);

  // Switch between the short silent loop and the full film with sound.
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    const want = withSound ? item.full : item.loop;
    if (el.dataset.mode === (withSound ? "full" : "loop")) return;
    el.dataset.mode = withSound ? "full" : "loop";
    el.dataset.fallback = "";
    el.src = want;
    el.muted = !withSound;
    el.loop = true;
    el.currentTime = 0;
    if (withSound || visible.current) el.play().catch(() => {});
  }, [withSound, item.full, item.loop]);

  const fallback = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const el = e.currentTarget;
    if (el.dataset.fallback) return;
    el.dataset.fallback = "1";
    el.src = item.video; // original file until the light copies are uploaded
    el.play().catch(() => {});
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px -10% 0px 0px" }}
      transition={{ duration: 0.8, delay: (index % 4) * 0.08, ease: [0.2, 0.7, 0.2, 1] }}
      className="group relative w-[72vw] shrink-0 snap-start sm:w-[46vw] md:w-[min(22vw,calc((100svh-320px)*0.5625))] md:min-w-[220px]"
    >
      <div className={`relative aspect-[9/16] overflow-hidden rounded-[1.4rem] bg-coal ring-1 transition-[box-shadow] duration-500 ${withSound ? "ring-ivory/70" : "ring-line group-hover:ring-ivory/30"}`}>
        <video ref={v} data-mode="loop" src={item.loop} poster={item.poster} muted loop playsInline preload="metadata" onError={fallback}
          className="h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.03]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 pr-20">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-mist">{item.tag}</p>
          <h3 className="mt-1 text-lg font-semibold leading-tight">{item.title}</h3>
          {item.subtitle && <p className="text-sm text-ivory/70">{item.subtitle}</p>}
        </div>
        <button type="button" onClick={() => onSound(!withSound)} aria-pressed={withSound}
          aria-label={withSound ? `Mute ${item.title}` : `Play ${item.title} with sound`}
          className="press absolute bottom-4 right-4 flex h-12 w-12 items-center justify-center rounded-full border border-ivory/25 bg-ink/60 backdrop-blur-md hover:border-ivory">
          {withSound ? <SpeakerOn /> : <SpeakerOff />}
        </button>
      </div>
    </motion.article>
  );
}

const SpeakerOff = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M11 5 6 9H3v6h3l5 4V5z" /><path d="m22 9-6 6M16 9l6 6" />
  </svg>
);
const SpeakerOn = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M11 5 6 9H3v6h3l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
  </svg>
);
