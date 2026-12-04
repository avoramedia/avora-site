"use client";
import { useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { addTimedNote } from "@/app/portal/actions";
import type { Revision } from "@/lib/data";
import { clock } from "./clock";
import { Player } from "./Player";
import type { GalleryFile } from "./Gallery";

const mb = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`);

// A delivered film. Clients can pause anywhere and leave a note pinned to that moment; every note shows as a marker on the timeline.
export function FilmCard({ v, projectId, notes, canComment }: { v: GalleryFile; projectId: string; notes: Revision[]; canComment: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [now, setNow] = useState(0);
  const [draft, setDraft] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  // Drive tells us the film's shape up front, so the frame is the right size before anything loads.
  const known = v.w && v.h ? v.w / v.h : undefined;
  const vertical = known ? known < 1 : /9x16|vertical|reel|short/i.test(v.name);
  const [ratio, setRatio] = useState(known ?? (vertical ? 9 / 16 : 16 / 9));
  const mine = notes.filter((n) => n.file_id === v.id && n.at_seconds != null).sort((a, b) => a.at_seconds! - b.at_seconds!);

  const begin = () => { ref.current?.pause(); setDraft(ref.current?.currentTime ?? now); setMsg(null); };
  const save = () => start(async () => {
    const r = await addTimedNote(projectId, v.id, v.name, draft ?? 0, text);
    setMsg(r);
    if (r.ok) { setText(""); setDraft(null); }
  });

  return (
    <figure data-film className="flex-none snap-start" style={{ width: `calc(var(--film-h) * ${ratio})`, maxWidth: "calc(100vw - 2.5rem)" }}>
      <div className="flex h-[var(--film-h)] max-h-[calc((100vw-2.5rem)/var(--r))] items-center" style={{ ["--r" as string]: ratio }}>
        {v.src ? (
          <Player ref={ref} id={`film-${v.id}`} src={v.src} poster={v.thumb ? `${v.thumb}?w=1600` : undefined} ratio={known} seconds={v.secs} guessVertical={vertical} onTime={setNow} onRatio={setRatio}
            markers={mine.map((n) => ({ id: n.id, at: n.at_seconds!, label: `${clock(n.at_seconds!)} · ${n.body}` }))} />
        ) : <div className="h-full w-full rounded-2xl bg-black" />}
      </div>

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
