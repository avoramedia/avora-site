"use client";
import { useState } from "react";
import { addressCompare } from "@/lib/search";
import { AnimatePresence, motion } from "motion/react";
import type { Project } from "@/lib/data";
import { CopyLink, ProjectRow } from "./ProjectRow";
import { tone } from "./look";
import { inRevision } from "@/lib/revision";
import { monthStart } from "@/lib/plan";

type Lane = { key: string; title: string; status: string; list: Project[]; empty: string };

/** Pipeline: colour-coded counters that double as filters, then the projects in each lane. */
export function Board({ projects: all }: { projects: Project[] }) {
  // Monthly plan projects get their own lane so one-offs and plans never mix.
  const thisMonth = monthStart(new Date());
  const monthlyLane = all.filter((p) => p.kind === "monthly" && p.status !== "cancelled" && (p.status !== "delivered" || p.plan_month === thisMonth));
  const projects = all.filter((p) => p.kind !== "monthly" || (p.status === "delivered" && p.plan_month !== thisMonth));
  const lanes: Lane[] = [
    { key: "monthly", title: "Monthly", status: "monthly", list: monthlyLane, empty: "No monthly projects this month. Start one from Monthly clients." },
    { key: "new", title: "Requests", status: "requested", list: projects.filter((p) => p.status === "requested"), empty: "" },
    { key: "up", title: "Upcoming shoots", status: "scheduled", list: projects.filter((p) => p.status === "scheduled"), empty: "Nothing on the calendar yet." },
    { key: "edit", title: "In editing", status: "editing", list: projects.filter((p) => p.status === "shot" || p.status === "editing"), empty: "Nothing in the edit bay." },
    { key: "fix", title: "Revision", status: "revision", list: projects.filter(inRevision), empty: "No change requests. Clean slate." },
    { key: "done", title: "Delivered", status: "delivered", list: projects.filter((p) => p.status === "delivered" && !inRevision(p)).reverse(), empty: "Nothing delivered yet." },
  ];
  const order = ["monthly", "up", "edit", "fix", "done", "new"];
  lanes.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  const [only, setOnly] = useState<string | null>(null);
  // Requests (e.g. monthly-plan inquiries) only show up when there are some.
  const shown = (only ? lanes.filter((l) => l.key === only) : lanes).filter((l) => l.key !== "new" || l.list.length);
  return (
    <>
      <div role="tablist" aria-label="Filter projects" className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {lanes.filter((l) => l.key !== "new").map((l) => {
          const t = tone[l.status];
          const count = l.list.length;
          const on = only === l.key;
          return (
            <motion.button key={l.key} role="tab" aria-selected={on} whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }}
              onClick={() => setOnly(on ? null : l.key)}
              className={`relative overflow-hidden rounded-3xl border p-5 text-left transition-colors ${on ? "border-ivory/60 bg-coal" : "border-line bg-coal/60 hover:border-zinc-600"}`}>
              <span aria-hidden className={`absolute -right-6 -top-6 size-24 rounded-full ${t.dot} opacity-[0.12] blur-2xl`} />
              <span className="flex items-center gap-2 text-xs text-mist"><span className={`size-2 rounded-full ${t.dot}`} />{l.title}</span>
              <motion.span key={count} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-3 block text-5xl font-black italic tracking-tight">{count}</motion.span>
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
                {l.key === "done" && l.list.length ? <Delivered list={l.list} /> : l.list.length ? l.list.map((p) => <ProjectRow key={p.id} p={p} />) : <p className="rounded-3xl border border-dashed border-line px-5 py-6 text-sm text-mist">{l.empty}</p>}
              </div>
            </motion.section>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}

/** Delivered work waiting on payment stays open on top (Paid switch, Copy client link); paid work folds away by client. */
function Delivered({ list }: { list: Project[] }) {
  const unpaid = list.filter((p) => p.paid_at === null);
  const paid = list.filter((p) => p.paid_at !== null);
  return (
    <>
      {unpaid.length > 0 && <p className="text-xs text-amber-100">🔒 Waiting on payment · {unpaid.length}</p>}
      {unpaid.map((p) => <ProjectRow key={p.id} p={p} />)}
      {paid.length > 0 && <ByClient list={paid} />}
    </>
  );
}

/** Finished work, one fold per client (A to Z, addresses A to Z inside) so 38 Jody Buck listings don't bury the active jobs. */
function ByClient({ list }: { list: Project[] }) {
  const groups = new Map<string, Project[]>();
  for (const p of list) { const k = p.clients?.name ?? "No client"; groups.set(k, [...(groups.get(k) ?? []), p]); }
  const sorted = [...groups].sort((a, b) => a[0].localeCompare(b[0], undefined, { sensitivity: "base" }));
  for (const [, ps] of sorted) ps.sort((a, b) => addressCompare(a.address, b.address));
  return <>{sorted.map(([name, ps]) => <ClientFold key={name} name={name} list={ps} />)}</>;
}

function ClientFold({ name, list }: { name: string; list: Project[] }) {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<string | null>(null);
  const last = list.map((p) => p.delivered_at).filter(Boolean).sort().at(-1);
  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-coal/60">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-coal">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-300/10 text-sm font-semibold text-emerald-200">{name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{name}</span>
          <span className="block text-xs text-mist">{list.length} delivered {list.length === 1 ? "project" : "projects"}{last ? ` · last ${new Date(last).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" })}` : ""}</span>
        </span>
        <motion.span animate={{ rotate: open ? 90 : 0 }} className="text-mist">›</motion.span>
      </button>
      {open && list[0]?.client_id && <a href={`/portal?as=${list[0].client_id}`} className="block border-t border-line/70 px-5 py-2 text-xs text-sky-200 hover:bg-coal">👀 View {name}&apos;s portal</a>}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
            <ul className="divide-y divide-line/70 border-t border-line/70">
              {list.map((p) => (
                <li key={p.id} className="px-5 py-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="min-w-0 flex-1 truncate text-sm">{p.address}</span>
                    <span className="text-xs text-mist">{p.package}</span>
                    {p.drive_folder_id && <a href={`https://drive.google.com/drive/folders/${p.drive_folder_id}`} target="_blank" rel="noreferrer" className="text-xs text-mist hover:text-ivory">Drive ↗</a>}
                    <a href={`/portal/projects/${p.id}`} className="text-xs text-mist hover:text-ivory">View</a>
                    <CopyLink id={p.id} small />
                    <button type="button" onClick={() => setEdit(edit === p.id ? null : p.id)} className="text-xs text-mist underline underline-offset-4 hover:text-ivory">{edit === p.id ? "Close" : "Edit"}</button>
                  </div>
                  {edit === p.id && <div className="mt-3"><ProjectRow p={p} /></div>}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
