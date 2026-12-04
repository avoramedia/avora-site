"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** A project's films side by side, same height, scrolled with arrows (or swipe). */
export function FilmRail({ count, children }: { count: number; children: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: count <= 1 });
  useEffect(() => {
    const el = rail.current!;
    const check = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    check(); el.addEventListener("scroll", check, { passive: true }); window.addEventListener("resize", check);
    return () => { el.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
  }, []);
  const go = (dir: 1 | -1) => {
    const el = rail.current!;
    const cards = [...el.querySelectorAll<HTMLElement>("[data-film]")];
    const x = el.scrollLeft;
    const target = dir > 0 ? cards.find((c) => c.offsetLeft > x + 8) : [...cards].reverse().find((c) => c.offsetLeft < x - 8);
    el.scrollTo({ left: target ? target.offsetLeft - cards[0].offsetLeft : dir > 0 ? el.scrollWidth : 0, behavior: "smooth" });
  };
  const arrow = "grid size-11 place-items-center rounded-full border border-line text-ivory transition-opacity hover:border-ivory disabled:opacity-30";
  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <h2 className="eyebrow">Films · {count}</h2>
        {count > 1 && (
          <div className="flex gap-2">
            <button type="button" aria-label="Previous film" onClick={() => go(-1)} disabled={edge.start} className={arrow}>←</button>
            <button type="button" aria-label="Next film" onClick={() => go(1)} disabled={edge.end} className={arrow}>→</button>
          </div>
        )}
      </div>
      <div ref={rail} className="mt-6 flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4 [--film-h:min(58vh,520px)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
    </>
  );
}
