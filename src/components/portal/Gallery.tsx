"use client";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

export type GalleryFile = { id: string; name: string; mimeType: string; size: number; src: string; thumb: string };
export type GalleryGroup = { folder: string; files: GalleryFile[] };

const mb = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`);
const dl = (f: GalleryFile) => (f.src ? `${f.src}?download=1` : undefined);

export function Gallery({ groups, title }: { groups: GalleryGroup[]; title: string }) {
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
          <h2 className="eyebrow">Films</h2>
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            {videos.map((v) => {
              const vertical = /9x16|vertical|reel|short/i.test(v.name);
              return (
                <figure key={v.id} className={vertical ? "md:max-w-xs" : "md:col-span-2"}>
                  <div className={`overflow-hidden rounded-2xl bg-coal ${vertical ? "aspect-[9/16]" : "aspect-video"}`}>
                    {v.src ? <video src={v.src} controls playsInline preload="metadata" className="h-full w-full object-contain" /> : null}
                  </div>
                  <figcaption className="mt-3 flex items-center justify-between gap-4 text-sm">
                    <span className="truncate">{v.name}</span>
                    <a href={dl(v)} className="shrink-0 rounded-full border border-line px-4 py-2 hover:border-ivory">Download · {mb(v.size)}</a>
                  </figcaption>
                </figure>
              );
            })}
          </div>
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
                        <img src={f.thumb} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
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

      {open !== null && photos[open] && createPortal(
        <div role="dialog" aria-modal="true" aria-label={photos[open].name} className="fixed inset-0 z-[100] flex flex-col bg-ink/95 backdrop-blur" onClick={() => setOpen(null)}>
          <div className="flex items-center justify-between px-5 py-4 text-sm" onClick={(e) => e.stopPropagation()}>
            <span className="truncate text-mist">{open + 1} / {photos.length} · {photos[open].name}</span>
            <div className="flex gap-2">
              <a href={dl(photos[open])} className="rounded-full border border-line px-4 py-2 hover:border-ivory">Download</a>
              <button onClick={() => setOpen(null)} className="rounded-full border border-line px-4 py-2 hover:border-ivory">Close</button>
            </div>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setOpen((open - 1 + photos.length) % photos.length)} className="absolute left-2 z-10 rounded-full bg-ink/60 px-4 py-3 md:left-6" aria-label="Previous">←</button>
            {photos[open].src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photos[open].src} alt={photos[open].name} className="max-h-full max-w-full rounded-lg object-contain" />
            ) : <div className="aspect-[3/2] w-full max-w-4xl rounded-lg bg-gradient-to-br from-coal to-line" />}
            <button onClick={() => setOpen((open + 1) % photos.length)} className="absolute right-2 z-10 rounded-full bg-ink/60 px-4 py-3 md:right-6" aria-label="Next">→</button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
