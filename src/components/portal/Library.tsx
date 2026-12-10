"use client";
import Link from "next/link";
import { hasFiles, isLocked } from "@/lib/paid";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Project } from "@/lib/data";
import { fmtDate } from "./Status";
import { inRevision } from "@/lib/revision";
import { Select } from "@/components/ui/Select";

const chip: Record<string, string> = {
  requested: "bg-amber-300/15 text-amber-100", scheduled: "bg-sky-300/15 text-sky-100", shot: "bg-violet-300/15 text-violet-100",
  editing: "bg-fuchsia-300/15 text-fuchsia-100", revision: "bg-orange-300/15 text-orange-100", delivered: "bg-emerald-300/15 text-emerald-100", cancelled: "bg-zinc-500/20 text-zinc-300",
};
const glow: Record<string, string> = {
  requested: "from-amber-300/25", scheduled: "from-sky-300/25", shot: "from-violet-300/25", editing: "from-fuchsia-300/25", revision: "from-orange-300/25", delivered: "from-emerald-300/20", cancelled: "from-zinc-500/20",
};
const label: Record<string, string> = { requested: "Requested", scheduled: "Scheduled", shot: "Shot", editing: "Editing", revision: "Revision", delivered: "Ready", cancelled: "Cancelled" };

type Filter = "all" | "active" | "delivered";

/** Every listing the client has with us: search by address, filter by stage, sort. */
export function Library({ projects, suffix = "", title }: { projects: Project[]; suffix?: string; title?: React.ReactNode }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<"new" | "az">("new");
  const active = (p: Project) => (p.status !== "delivered" && p.status !== "cancelled") || inRevision(p);
  const counts = { all: projects.length, active: projects.filter(active).length, delivered: projects.filter((p) => p.status === "delivered" && !inRevision(p)).length };
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return projects
      .filter((p) => filter === "all" || (filter === "active" ? active(p) : p.status === "delivered" && !inRevision(p)))
      .filter((p) => !needle || `${p.address} ${p.package}`.toLowerCase().includes(needle))
      .sort((a, b) => sort === "az" ? a.address.localeCompare(b.address, undefined, { numeric: true })
        : Date.parse(b.delivered_at ?? b.shoot_at ?? b.created_at) - Date.parse(a.delivered_at ?? a.shoot_at ?? a.created_at));
  }, [projects, q, filter, sort]);

  return (
    <section className="mt-16">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h2 className="display text-3xl md:text-4xl">{title ?? <>Your <em>listings</em></>}</h2>
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "active", "delivered"] as Filter[]).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f}
              className={`relative rounded-full px-4 py-2 text-sm transition-colors ${filter === f ? "text-ink" : "text-mist hover:text-ivory"}`}>
              {filter === f && <motion.span layoutId="lib-filter" className="absolute inset-0 rounded-full bg-ivory" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative">{f === "all" ? "All" : f === "active" ? "In progress" : "Ready"} · {counts[f]}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5 flex gap-3">
        <label className="relative flex-1">
          <span className="sr-only">Search listings</span>
          <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-mist" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by address" aria-label="Search listings"
            className="w-full rounded-full border border-line bg-coal py-3 pl-11 pr-4 text-base outline-none transition-colors focus:border-silver" />
        </label>
        <Select value={sort} onChange={(v) => setSort(v as "new" | "az")} label="Sort" className="w-36 shrink-0"
          options={[{ value: "new", label: "Newest" }, { value: "az", label: "A to Z" }]} />
      </div>

      {list.length === 0 ? (
        <p className="mt-8 rounded-3xl border border-dashed border-line p-8 text-mist">
          {projects.length ? <>No listings match &ldquo;{q}&rdquo;.</> : <>Nothing here yet. <Link href="/book" className="text-ivory underline underline-offset-4">Book your first shoot</Link>.</>}
        </p>
      ) : (
        <motion.ul layout className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence initial={false}>
            {list.map((p) => (
              <motion.li key={p.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25 }}>
                <Card p={p} suffix={suffix} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </section>
  );
}

function Card({ p, suffix }: { p: Project; suffix: string }) {
  const [img, setImg] = useState(p.status === "delivered");
  const shown = inRevision(p) ? "revision" : p.status;
  const locked = isLocked(p) && hasFiles(p);
  const when = inRevision(p) ? "Changes in progress" : locked ? "🔒 Ready · unlocks once your invoice is paid" : p.status === "delivered" ? `Delivered ${fmtDate(p.delivered_at, false)}` : p.shoot_at ? `Shoot ${fmtDate(p.shoot_at)}` : "Shoot to be scheduled";
  return (
    <Link href={`/portal/projects/${p.id}${suffix}`} className="group block overflow-hidden rounded-3xl border border-line bg-coal transition-colors hover:border-zinc-500">
      <div className={`relative aspect-[4/3] overflow-hidden bg-gradient-to-br ${glow[shown]} via-coal to-ink`}>
        {img && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/cover/${p.id}`} alt="" loading="lazy" onError={() => setImg(false)}
            className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105" />
        )}
        {!img && <span aria-hidden className="absolute bottom-3 right-5 text-7xl font-black italic text-ivory/[0.06]">{p.address.match(/^\d+/)?.[0] ?? "A"}</span>}
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink/90 to-transparent" />
        <span className={`absolute left-4 top-4 rounded-full px-3 py-1 text-xs backdrop-blur-md ${chip[shown]}`}>{label[shown]}</span>
        <span className="absolute bottom-4 right-4 rounded-full bg-ivory px-3 py-1 text-xs font-medium text-ink opacity-0 transition-opacity group-hover:opacity-100">{locked ? "Pay to unlock →" : p.status === "delivered" ? "View files →" : "Track →"}</span>
      </div>
      <div className="p-5">
        <h3 className="truncate text-lg font-semibold tracking-tight">{p.address}</h3>
        <p className="mt-1 truncate text-sm text-mist">{p.package}</p>
        <p className="mt-3 text-xs text-mist/80">{when}</p>
      </div>
    </Link>
  );
}
