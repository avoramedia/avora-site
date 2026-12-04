"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Project } from "@/lib/data";
import { ProjectRow } from "./ProjectRow";
import { tone } from "./look";

type Lane = { key: string; title: string; status: string; list: Project[]; empty: string };

/** Pipeline: colour-coded counters that double as filters, then the projects in each lane. */
export function Board({ projects }: { projects: Project[] }) {
  const lanes: Lane[] = [
    { key: "new", title: "New requests", status: "requested", list: projects.filter((p) => p.status === "requested"), empty: "No new requests. Inbox zero." },
    { key: "up", title: "Upcoming shoots", status: "scheduled", list: projects.filter((p) => p.status === "scheduled"), empty: "Nothing on the calendar yet." },
    { key: "edit", title: "In editing", status: "editing", list: projects.filter((p) => p.status === "shot" || p.status === "editing"), empty: "Nothing in the edit bay." },
    { key: "done", title: "Delivered", status: "delivered", list: projects.filter((p) => p.status === "delivered").reverse(), empty: "Nothing delivered yet." },
  ];
  const [only, setOnly] = useState<string | null>(null);
  const shown = only ? lanes.filter((l) => l.key === only) : lanes;
  return (
    <>
      <div role="tablist" aria-label="Filter projects" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {lanes.map((l) => {
          const t = tone[l.status];
          const on = only === l.key;
          return (
            <motion.button key={l.key} role="tab" aria-selected={on} whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }}
              onClick={() => setOnly(on ? null : l.key)}
              className={`relative overflow-hidden rounded-3xl border p-5 text-left transition-colors ${on ? "border-ivory/60 bg-coal" : "border-line bg-coal/60 hover:border-zinc-600"}`}>
              <span aria-hidden className={`absolute -right-6 -top-6 size-24 rounded-full ${t.dot} opacity-[0.12] blur-2xl`} />
              <span className="flex items-center gap-2 text-xs text-mist"><span className={`size-2 rounded-full ${t.dot}`} />{l.title}</span>
              <motion.span key={l.list.length} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-3 block text-5xl font-black italic tracking-tight">{l.list.length}</motion.span>
              {on && <span className="mt-1 block text-xs text-mist">Showing only these · tap to clear</span>}
            </motion.button>
          );
        })}
      </div>

      <div className="mt-12 space-y-14">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((l) => (
            <motion.section key={l.key} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              <h2 className="flex items-center gap-3 text-sm text-mist">
                <span className={`size-2 rounded-full ${tone[l.status].dot}`} /><span className="text-ivory">{l.title}</span> · {l.list.length}
              </h2>
              <div className="mt-4 space-y-4">
                {l.list.length ? l.list.map((p) => <ProjectRow key={p.id} p={p} />) : <p className="rounded-3xl border border-dashed border-line px-5 py-6 text-sm text-mist">{l.empty}</p>}
              </div>
            </motion.section>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
