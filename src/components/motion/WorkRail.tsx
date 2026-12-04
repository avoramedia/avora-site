"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";

export type WorkItem = { title: string; subtitle: string; tag: string; video: string; full: string; loop: string; poster: string };

/**
 * Vertical (9:16) films. On desktop the section pins and scrolling moves the row sideways;
 * on phones it's a swipeable row. Each film loops silently; the sound button plays it from the start with audio.
 */
export function WorkRail({ items }: { items: WorkItem[] }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const [sound, setSound] = useState<number | null>(null);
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
    <section id="work" ref={section} style={{ height: pinned ? `calc(100vh + ${distance}px)` : undefined }} className="relative">
        <div className={pinned ? "sticky top-0 flex h-screen flex-col justify-center overflow-hidden" : "py-24"}>
          <div className="mx-auto mb-10 flex w-full max-w-7xl flex-col justify-between gap-6 px-5 md:flex-row md:items-end md:px-8">
            <div>
              <p className="eyebrow">Selected work</p>
              <h2 className="display mt-4 text-5xl md:text-7xl">Recent <em>work.</em></h2>
            </div>
            <p className="max-w-sm text-mist">Built vertical, for the feed. {pinned ? "Keep scrolling" : "Swipe"} to see more, and tap the sound button on any film to listen.</p>
          </div>
          <motion.div
            ref={track}
            style={pinned ? { x } : undefined}
            className={`flex gap-4 px-5 md:gap-6 md:px-8 ${pinned ? "w-max" : "snap-x snap-mandatory overflow-x-auto pb-4 [scrollbar-width:none]"}`}
          >
            {items.map((it, i) => (
              <Card key={it.title} item={it} index={i} withSound={sound === i} onSound={(on) => setSound(on ? i : null)} />
            ))}
          </motion.div>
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
      className="group relative w-[72vw] shrink-0 snap-center sm:w-[46vw] md:w-[min(22vw,calc((100svh-320px)*0.5625))] md:min-w-[220px]"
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
