"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { addTimedNote } from "@/app/portal/actions";
import type { Revision } from "@/lib/data";
import { clock } from "./clock";
import type { GalleryFile } from "./Gallery";

const mb = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`);

// A delivered film. Clients can pause anywhere and leave a note pinned to that moment; every note shows as a marker on the timeline.
export function FilmCard({ v, projectId, notes, canComment }: { v: GalleryFile; projectId: string; notes: Revision[]; canComment: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [now, setNow] = useState(0);
  const [dur, setDur] = useState(0);
  const [draft, setDraft] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  const vertical = /9x16|vertical|reel|short/i.test(v.name);
  const mine = notes.filter((n) => n.file_id === v.id && n.at_seconds != null).sort((a, b) => a.at_seconds! - b.at_seconds!);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const t = () => setNow(el.currentTime), d = () => setDur(el.duration || 0);
    el.addEventListener("timeupdate", t); el.addEventListener("loadedmetadata", d); d();
    return () => { el.removeEventListener("timeupdate", t); el.removeEventListener("loadedmetadata", d); };
  }, []);

  const seek = (at: number) => { const el = ref.current; if (el) { el.currentTime = at; el.play().catch(() => {}); } };
  const begin = () => { ref.current?.pause(); setDraft(ref.current?.currentTime ?? now); setMsg(null); };
  const save = () => start(async () => {
    const r = await addTimedNote(projectId, v.id, v.name, draft ?? 0, text);
    setMsg(r);
    if (r.ok) { setText(""); setDraft(null); }
  });

  return (
    <figure className={vertical ? "md:max-w-xs" : "md:col-span-2"}>
      <div className={`overflow-hidden rounded-2xl bg-coal ${vertical ? "aspect-[9/16]" : "aspect-video"}`}>
        {v.src ? <video id={`film-${v.id}`} ref={ref} src={v.src} controls playsInline preload="metadata" className="h-full w-full object-contain" /> : null}
      </div>

      {/* Markers: one per note, at its moment in the film. */}
      {dur > 0 && mine.length > 0 && (
        <div className="relative mt-3 h-6" aria-label="Notes on this film">
          <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
          {mine.map((n) => (
            <button key={n.id} type="button" onClick={() => seek(n.at_seconds!)} title={`${clock(n.at_seconds!)} · ${n.body}`} aria-label={`Note at ${clock(n.at_seconds!)}`}
              className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ivory ring-4 ring-ink transition-transform hover:scale-125"
              style={{ left: `${Math.min(100, (n.at_seconds! / dur) * 100)}%` }} />
          ))}
        </div>
      )}

      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="min-w-0 truncate">{v.name}</span>
        <span className="flex shrink-0 gap-2">
          {canComment && v.src && draft === null && (
            <button type="button" onClick={begin} className="press rounded-full bg-ivory px-4 py-2 font-medium text-ink">Add a note at {clock(now)}</button>
          )}
          {v.src && <a href={`${v.src}?download=1`} className="rounded-full border border-line px-4 py-2 hover:border-ivory">Download · {mb(v.size)}</a>}
        </span>
      </figcaption>

      <AnimatePresence>
        {draft !== null && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-3 rounded-2xl border border-ivory/30 bg-coal p-4">
              <p className="text-xs text-mist">Note at <span className="rounded-full bg-ivory px-2 py-0.5 font-medium text-ink">{clock(draft)}</span></p>
              <label htmlFor={`note-${v.id}`} className="sr-only">Note at {clock(draft)}</label>
              <textarea id={`note-${v.id}`} autoFocus rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="What should change here?"
                className="mt-3 w-full rounded-xl border border-line bg-ink px-3 py-2 text-base outline-none focus:border-silver" />
              <div className="mt-3 flex gap-2">
                <button type="button" disabled={pending} onClick={save} className="press rounded-full bg-ivory px-5 py-2 text-sm font-medium text-ink disabled:opacity-60">{pending ? "Saving…" : "Save note"}</button>
                <button type="button" onClick={() => { setDraft(null); setText(""); }} className="rounded-full px-4 py-2 text-sm text-mist hover:text-ivory">Cancel</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {msg && <p role="status" className={`mt-2 text-sm ${msg.ok ? "text-silver" : "text-red-300"}`}>{msg.message}</p>}
    </figure>
  );
}
