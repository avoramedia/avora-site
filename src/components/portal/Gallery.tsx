"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Revision } from "@/lib/data";
import { FilmCard } from "./FilmCard";
import { FilmRail } from "./FilmRail";

export type GalleryFile = { id: string; name: string; mimeType: string; size: number; src: string; thumb: string; w?: number; h?: number; secs?: number };
export type GalleryGroup = { folder: string; files: GalleryFile[] };

const mb = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`);
const dl = (f: GalleryFile) => (f.src ? `${f.src}?download=1` : undefined);

export function Gallery({ groups, title, projectId, notes = [], canComment = false }: { groups: GalleryGroup[]; title: string; projectId: string; notes?: Revision[]; canComment?: boolean }) {
  const videos = groups.flatMap((g) => g.files.filter((f) => f.mimeType.startsWith("video/")));
  const photoGroups = groups.map((g) => ({ ...g, files: g.files.filter((f) => f.mimeType.startsWith("image/")) })).filter((g) => g.files.length);
  const others = groups.flatMap((g) => g.files.filter((f) => !f.mimeType.startsWith("video/") && !f.mimeType.startsWith("image/")));
  const photos = photoGroups.flatMap((g) => g.files);
  const [open, setOpen] = useState<number | null>(null);
  const [zipping, setZipping] = useState<string | null>(null);

  const zipPhotos = useCallback(async () => {
    if (!photos.length || !photos[0].src) return;
    setZipping("Preparing…");
    try {
      const { downloadZip } = await import("client-zip");
      let done = 0;
      async function* files() {
        for (const f of photos) {
          const r = await fetch(`${f.src}?download=1`);
          done++; setZipping(`Packing ${done} of ${photos.length}…`);
          yield { name: f.name, input: r };
        }
      }
      const blob = await downloadZip(files()).blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${title} - Photos.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    } finally { setZipping(null); }
  }, [photos, title]);

  useEffect(() => {
    if (open === null) return;
    const on = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % photos.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + photos.length) % photos.length));
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [open, photos.length]);

  if (!groups.length) return <p className="rounded-2xl border border-line p-8 text-mist">Files are being uploaded. Check back shortly.</p>;

  return (
    <div className="space-y-20">
      {videos.length > 0 && (
        <section>
          <FilmRail count={videos.length}>
            {videos.map((v) => <FilmCard key={v.id} v={v} projectId={projectId} notes={notes} canComment={canComment} />)}
          </FilmRail>
        </section>
      )}

      {photos.length > 0 && (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="eyebrow">Photos · {photos.length}</h2>
            <button onClick={zipPhotos} disabled={!!zipping} className="rounded-full bg-ivory px-5 py-3 text-sm font-medium text-ink disabled:opacity-70">{zipping ?? "Download all photos"}</button>
          </div>
          {photoGroups.map((g) => (
            <div key={g.folder} className="mt-6">
              {photoGroups.length > 1 && <h3 className="mb-3 text-sm text-mist">{g.folder}</h3>}
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                {g.files.map((f) => {
                  const idx = photos.indexOf(f);
                  return (
                    <button key={f.id} onClick={() => setOpen(idx)} className="group relative aspect-[3/2] overflow-hidden rounded-lg bg-gradient-to-br from-coal to-line" aria-label={`Open ${f.name}`}>
                      {f.thumb && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={small(f)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      )}

      {others.length > 0 && (
        <section>
          <h2 className="eyebrow">Other files</h2>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {others.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-4 py-4">
                <span className="truncate">{f.name}</span>
                <a href={dl(f)} className="shrink-0 text-sm text-silver">Download · {mb(f.size)}</a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {open !== null && photos[open] && createPortal(<Lightbox photos={photos} index={open} setIndex={setOpen} />, document.body)}
    </div>
  );
}

// Screen-sized copy from Drive (a few hundred KB) instead of the full original, so flipping is quick.
const big = (f: GalleryFile) => (f.thumb ? `${f.thumb}?w=1920` : f.src);
const small = (f: GalleryFile) => (f.thumb ? `${f.thumb}?w=640` : "");

function Lightbox({ photos, index, setIndex }: { photos: GalleryFile[]; index: number; setIndex: (i: number | null) => void }) {
  const f = photos[index];
  const n = photos.length;
  const go = (d: number) => setIndex((index + d + n) % n);
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const touch = useRef<number | null>(null);
  // Warm up the photos on either side so the next tap shows instantly.
  useEffect(() => {
    for (const d of [1, -1, 2]) { const p = photos[(index + d + n) % n]; if (p && big(p)) { const im = new Image(); im.src = big(p); } }
  }, [index, n, photos]);
  const arrow = "absolute z-10 grid h-12 w-12 place-items-center rounded-full border border-ivory/15 bg-ink/70 text-lg text-ivory shadow-lg backdrop-blur transition duration-150 hover:scale-105 hover:border-ivory/50 hover:bg-ink active:scale-90 active:bg-ivory active:text-ink md:h-14 md:w-14";
  return (
    <div role="dialog" aria-modal="true" aria-label={f.name} className="fixed inset-0 z-[100] flex flex-col bg-ink/95 backdrop-blur" onClick={() => setIndex(null)}>
      <div className="flex items-center justify-between px-5 py-4 text-sm" onClick={(e) => e.stopPropagation()}>
        <span className="truncate text-mist">{index + 1} / {n} · {f.name}</span>
        <div className="flex gap-2">
          {f.src && <a href={`${f.src}?download=1`} className="rounded-full border border-line px-4 py-2 transition hover:border-ivory active:scale-95">Download</a>}
          <button onClick={() => setIndex(null)} className="rounded-full border border-line px-4 py-2 transition hover:border-ivory active:scale-95">Close</button>
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center p-4" onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { if (touch.current === null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); }}>
        <button onClick={() => go(-1)} className={`${arrow} left-2 md:left-6`} aria-label="Previous">←</button>
        {big(f) ? (
          <div className="relative grid h-full w-full place-items-center">
            {/* Small copy shows at once (usually already cached from the grid), the sharp one fades in over it. */}
            {small(f) && !loaded[f.id] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={small(f)} alt="" aria-hidden className="absolute max-h-full max-w-full rounded-lg object-contain blur-sm" />
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={f.id} src={big(f)} alt={f.name} decoding="async" onLoad={() => setLoaded((l) => ({ ...l, [f.id]: true }))}
              className={`relative max-h-full max-w-full rounded-lg object-contain transition-opacity duration-200 ${loaded[f.id] || !small(f) ? "opacity-100" : "opacity-0"}`} />
          </div>
        ) : <div className="aspect-[3/2] w-full max-w-4xl rounded-lg bg-gradient-to-br from-coal to-line" />}
        <button onClick={() => go(1)} className={`${arrow} right-2 md:right-6`} aria-label="Next">→</button>
      </div>
    </div>
  );
}
