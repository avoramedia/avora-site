"use client";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { clock } from "./clock";

export type Marker = { id: string; at: number; label: string };

/**
 * Avora film player: sized to the film's own shape (vertical or wide, no grey bars), black frame,
 * minimal controls that fade while it plays, buffered bar, and note markers right on the timeline.
 */
export const Player = forwardRef<HTMLVideoElement, { id: string; src: string; poster?: string; ratio?: number; seconds?: number; guessVertical: boolean; markers?: Marker[]; onTime?: (t: number) => void; onRatio?: (r: number) => void }>(
  function Player({ id, src, poster, ratio: known, seconds, guessVertical, markers = [], onTime, onRatio }, outer) {
    const ref = useRef<HTMLVideoElement>(null);
    useImperativeHandle(outer, () => ref.current!, []);
    const box = useRef<HTMLDivElement>(null);
    const [ratio, setRatio] = useState(known ?? (guessVertical ? 9 / 16 : 16 / 9));
    const [playing, setPlaying] = useState(false);
    const [waiting, setWaiting] = useState(false);
    const [muted, setMuted] = useState(false);
    const [t, setT] = useState(0);
    const [dur, setDur] = useState(seconds ?? 0);
    const [buf, setBuf] = useState(0);
    const [idle, setIdle] = useState(false);
    const [scrub, setScrub] = useState<number | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

    const wake = useCallback(() => {
      setIdle(false);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setIdle(true), 2200);
    }, []);

    useEffect(() => {
      const v = ref.current!;
      const on = (e: string, f: () => void) => { v.addEventListener(e, f); return () => v.removeEventListener(e, f); };
      const offs = [
        on("loadedmetadata", () => { setDur(v.duration || 0); if (v.videoWidth && v.videoHeight) setRatio(v.videoWidth / v.videoHeight); }),
        on("timeupdate", () => { setT(v.currentTime); onTime?.(v.currentTime); }),
        on("progress", () => { if (v.buffered.length) setBuf(v.buffered.end(v.buffered.length - 1)); }),
        on("play", () => { setPlaying(true); wake(); }),
        on("pause", () => { setPlaying(false); setIdle(false); }),
        on("waiting", () => setWaiting(true)),
        on("playing", () => setWaiting(false)),
        on("canplay", () => setWaiting(false)),
        on("volumechange", () => setMuted(v.muted)),
      ];
      if (v.readyState >= 1) { setDur(v.duration || 0); if (v.videoWidth) setRatio(v.videoWidth / v.videoHeight); }
      return () => { offs.forEach((o) => o()); clearTimeout(timer.current); };
    }, [onTime, wake]);

    const toggle = () => { const v = ref.current!; if (v.paused) v.play().catch(() => {}); else v.pause(); };
    const seekTo = (s: number) => {
      const v = ref.current!;
      const at = Math.max(0, Math.min(dur || 0, s));
      setT(at);
      if (v.readyState >= 1) v.currentTime = at;
      else { v.addEventListener("loadedmetadata", () => { v.currentTime = at; }, { once: true }); v.load(); } // nothing loaded yet
    };
    const full = () => {
      const el = box.current!;
      const v = ref.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
      if (document.fullscreenElement) document.exitFullscreen();
      else if (el.requestFullscreen) el.requestFullscreen().catch(() => v.webkitEnterFullscreen?.());
      else v.webkitEnterFullscreen?.(); // iPhone
    };
    const fromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (dur || 0);
    };
    const shown = scrub ?? t;
    const hide = playing && idle && scrub === null;
    useEffect(() => { onRatio?.(ratio); }, [ratio, onRatio]);

    return (
      <div ref={box} onPointerMove={wake} onMouseLeave={() => playing && setIdle(true)}
        tabIndex={0} aria-label="Film player"
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === " " || e.key === "k") { e.preventDefault(); toggle(); }
          if (e.key === "ArrowRight") seekTo(t + 5);
          if (e.key === "ArrowLeft") seekTo(t - 5);
          if (e.key === "m") ref.current!.muted = !ref.current!.muted;
          if (e.key === "f") full();
        }}
        className={`group relative h-full overflow-hidden rounded-2xl bg-black outline-none ring-ivory/40 focus-visible:ring-2 ${hide ? "cursor-none" : ""}`}
        style={{ aspectRatio: String(ratio) }}>
        <video id={id} ref={ref} src={poster ? src : `${src}#t=0.1`} poster={poster || undefined} playsInline preload={poster ? "none" : "metadata"} onClick={toggle} className="absolute inset-0 h-full w-full object-contain" />

        {/* Big play button while paused */}
        <AnimatePresence>
          {!playing && (
            <motion.button type="button" aria-label="Play" onClick={toggle}
              initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.15 }} transition={{ duration: 0.2 }}
              className="absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-ivory/90 text-ink shadow-2xl backdrop-blur md:size-20">
              <svg viewBox="0 0 24 24" className="ml-1 size-7 md:size-8" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z" /></svg>
            </motion.button>
          )}
        </AnimatePresence>
        {waiting && playing && <span aria-label="Loading" className="absolute left-1/2 top-1/2 size-10 -translate-x-1/2 -translate-y-1/2 animate-spin rounded-full border-2 border-ivory/20 border-t-ivory" />}

        {/* Controls */}
        <div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3 pb-3 pt-10 transition-opacity duration-300 md:px-4 ${hide ? "opacity-0" : "opacity-100"}`}>
          <div role="slider" aria-label="Seek" aria-valuemin={0} aria-valuemax={Math.round(dur)} aria-valuenow={Math.round(shown)} aria-valuetext={clock(shown)} tabIndex={0}
            onKeyDown={(e) => { if (e.key === "ArrowRight") seekTo(t + 5); if (e.key === "ArrowLeft") seekTo(t - 5); }}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setScrub(fromPointer(e)); }}
            onPointerMove={(e) => { if (scrub !== null) setScrub(fromPointer(e)); }}
            onPointerUp={(e) => { seekTo(fromPointer(e)); setScrub(null); }}
            className="group/bar relative flex h-5 cursor-pointer touch-none items-center">
            <div className="relative h-1 w-full overflow-hidden rounded-full bg-ivory/20 transition-[height] group-hover/bar:h-1.5">
              <div className="absolute inset-y-0 left-0 bg-ivory/30" style={{ width: `${dur ? (buf / dur) * 100 : 0}%` }} />
              <div className="absolute inset-y-0 left-0 bg-ivory" style={{ width: `${dur ? (shown / dur) * 100 : 0}%` }} />
            </div>
            <span className="pointer-events-none absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ivory opacity-0 shadow transition-opacity group-hover/bar:opacity-100" style={{ left: `${dur ? (shown / dur) * 100 : 0}%` }} />
            {dur > 0 && markers.map((m) => (
              <button key={m.id} type="button" title={m.label} aria-label={`Note at ${clock(m.at)}`}
                onPointerDown={(e) => e.stopPropagation()} onClick={() => { seekTo(m.at); ref.current!.play().catch(() => {}); }}
                className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300 ring-2 ring-black transition-transform hover:scale-150"
                style={{ left: `${Math.min(100, (m.at / dur) * 100)}%` }} />
            ))}
          </div>
          <div className="mt-1 flex items-center gap-3 text-ivory">
            <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play film"} className="grid size-8 place-items-center rounded-full hover:bg-ivory/10">
              {playing
                ? <svg viewBox="0 0 24 24" className="size-5" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
                : <svg viewBox="0 0 24 24" className="size-5" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z" /></svg>}
            </button>
            <span className="text-xs tabular-nums text-ivory/80">{clock(shown)} / {clock(dur)}</span>
            <span className="flex-1" />
            <button type="button" onClick={() => { ref.current!.muted = !ref.current!.muted; }} aria-label={muted ? "Unmute" : "Mute"} className="grid size-8 place-items-center rounded-full hover:bg-ivory/10">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" />
                {muted ? <path d="m17 9 5 5m0-5-5 5" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
              </svg>
            </button>
            <button type="button" onClick={full} aria-label="Full screen" className="grid size-8 place-items-center rounded-full hover:bg-ivory/10">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
            </button>
          </div>
        </div>
      </div>
    );
  },
);
