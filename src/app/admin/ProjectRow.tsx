"use client";
import { useActionState, useEffect, useState } from "react";
import { motion } from "motion/react";
import { addToCalendar, cancelShoot, revisionDelivered, updateProject } from "./actions";
import { inRevision, openRevisions } from "@/lib/revision";
import type { Project } from "@/lib/data";
import { toEasternLocal } from "@/lib/slots";
import { fmtDate } from "@/components/portal/Status";
import { field, tone } from "./look";
import { Select } from "@/components/ui/Select";

// Requested and cancelled aren't picked by hand: requests arrive from the site, and Cancel shoot has its own button.
const statuses = ["scheduled", "shot", "editing", "revision", "delivered"];

export function ProjectRow({ p }: { p: Project }) {
  const [state, action, pending] = useActionState(updateProject.bind(null, p.id), null);
  const [cal, addCal, adding] = useActionState(addToCalendar.bind(null, p.id), null);
  const [cancelled, doCancel, cancelling] = useActionState(cancelShoot.bind(null, p.id), null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [changing, setChanging] = useState(!p.shoot_at);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { if (state?.ok) setDirty(false); }, [state]);
  const [rev, sendRev, sendingRev] = useActionState(revisionDelivered.bind(null, p.id), null);
  const wasRevision = p.status === "delivered" && inRevision(p);
  const [status, setStatus] = useState<string>(wasRevision ? "revision" : p.status);
  const revising = status === "revision" && !rev?.ok;
  const t = tone[status] ?? tone.requested;
  const notes = revising ? openRevisions(p) : p.revision_requests?.length ?? 0;
  const folder = p.drive_folder_id ? `https://drive.google.com/drive/folders/${p.drive_folder_id}` : "";
  return (
    <motion.form layout action={action} onChange={() => setDirty(true)}
      className="group relative overflow-hidden rounded-3xl border border-line bg-coal/80 p-5 transition-colors hover:border-zinc-600 md:p-6">
      <span aria-hidden className={`absolute inset-y-0 left-0 w-1 bg-gradient-to-b ${t.bar} to-transparent`} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <span className={`inline-flex items-center gap-2 rounded-full ${t.soft} px-3 py-1 text-xs ${t.text}`}>
            <span className={`size-1.5 rounded-full ${t.dot} ${status === "requested" ? "animate-pulse" : ""}`} />{t.label}
          </span>
          <p className="mt-3 text-xl font-semibold leading-tight tracking-tight">{p.address}</p>
          <p className="mt-1 text-sm text-mist">{p.clients?.name} · {p.package}{p.add_ons.length ? ` + ${p.add_ons.join(", ")}` : ""}</p>
          <p className="text-xs text-mist/80">{p.clients?.email ?? "No email yet"}{p.clients?.phone ? ` · ${p.clients.phone}` : ""}</p>
          {p.access_notes && <p className="mt-2 rounded-xl bg-ink/60 px-3 py-2 text-xs text-silver">📝 {p.access_notes}</p>}
        </div>
        <div className="flex items-center gap-2">
          {notes > 0 && <a href={`/portal/projects/${p.id}`} className="rounded-full bg-ivory px-3 py-1 text-xs font-medium text-ink">{notes} change {notes === 1 ? "request" : "requests"}</a>}
          {folder && <a href={folder} target="_blank" rel="noreferrer" className="rounded-full border border-line px-3 py-1 text-xs text-mist hover:text-ivory">Drive ↗</a>}
          {revising && (
            <button type="submit" formAction={sendRev} disabled={sendingRev} className="rounded-full bg-orange-300/15 px-3 py-1 text-xs text-orange-100 hover:bg-orange-300/25">{sendingRev ? "Sending…" : "✓ Revision delivered"}</button>
          )}
          {p.status === "scheduled" && p.shoot_at && !p.calendar_event_id && !cal?.ok && (
            <button type="submit" formAction={addCal} disabled={adding} className="rounded-full bg-red-400/15 px-3 py-1 text-xs text-red-200 hover:bg-red-400/25">{adding ? "Adding…" : "＋ Add to my calendar"}</button>
          )}
          <a href={`/portal/projects/${p.id}`} className="rounded-full border border-line px-3 py-1 text-xs text-mist hover:text-ivory">View</a>
          <a href={`/portal/projects/${p.id}?view=client`} className="rounded-full border border-line px-3 py-1 text-xs text-mist hover:text-ivory">Client view</a>
        </div>
      </div>

      <div className="mt-5 grid gap-3 border-t border-line/70 pt-4 sm:grid-cols-2 lg:grid-cols-[10rem_1fr_1.4fr_auto] lg:items-end">
        <div><label htmlFor={`status-${p.id}`} className="mb-1 block text-xs text-mist">Status</label>
          <Select id={`status-${p.id}`} name="status" value={status} capitalize onChange={(v) => { setStatus(v); setDirty(true); }}
            options={(p.status === "requested" && !wasRevision ? ["requested", ...statuses] : statuses).filter((s) => s !== "revision" || wasRevision).map((s) => ({ value: s }))} />
          {wasRevision && <input type="hidden" name="was_revision" value="1" />}</div>
        <div><span className="mb-1 block text-xs text-mist">Shoot date</span>
          {changing ? (
            <input type="datetime-local" name="shoot_at" aria-label="Shoot date" defaultValue={toEasternLocal(p.shoot_at)} className={`${field} w-full`} />
          ) : (
            <p className="flex items-center gap-3 py-2 text-sm">
              <span>📅 {fmtDate(p.shoot_at)}</span>
              <button type="button" onClick={() => setChanging(true)} className="text-xs text-mist underline underline-offset-4 hover:text-ivory">Change</button>
            </p>
          )}
        </div>
        <label><span className="mb-1 block text-xs text-mist">Drive folder link</span>
          <input name="drive" defaultValue={folder} placeholder="Paste the listing's Drive folder" className={`${field} w-full`} /></label>
        <div className="flex h-10 items-center gap-3">
          {p.status !== "delivered" && !cancelled?.ok && (confirmCancel ? (
            <span className="flex items-center gap-2 text-xs">
              <button type="submit" formAction={doCancel} disabled={cancelling} className="rounded-full bg-red-500/80 px-4 py-2 font-medium text-ivory">{cancelling ? "Cancelling…" : "Yes, cancel"}</button>
              <button type="button" onClick={() => setConfirmCancel(false)} className="text-mist underline underline-offset-4">Keep</button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirmCancel(true)} className="rounded-full border border-red-300/30 px-4 py-2 text-xs text-red-200 hover:bg-red-400/10">Cancel shoot</button>
          ))}
          {(dirty || pending) && (
            <motion.button initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} disabled={pending}
              className="press rounded-full bg-ivory px-5 py-2 text-sm font-medium text-ink disabled:opacity-60">{pending ? "Saving…" : "Save"}</motion.button>
          )}
        </div>
      </div>
      {cancelled?.message && <p role="status" className={`mt-3 text-sm ${cancelled.ok ? "text-silver" : "text-red-300"}`}>{cancelled.message}</p>}
      {rev?.message && <p role="status" className={`mt-3 text-sm ${rev.ok ? "text-emerald-200" : "text-red-300"}`}>{rev.message}</p>}
      {cal?.message && <p role="status" className={`mt-3 text-sm ${cal.ok ? "text-emerald-200" : "text-red-300"}`}>{cal.message}</p>}
      {state?.message && <p role="status" className={`mt-3 text-sm ${state.ok ? "text-emerald-200" : "text-red-300"}`}>{state.message}</p>}
    </motion.form>
  );
}
