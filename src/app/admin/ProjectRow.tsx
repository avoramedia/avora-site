"use client";
import { useActionState, useEffect, useState } from "react";
import { motion } from "motion/react";
import { addToCalendar, cancelShoot, deleteProject, revisionDelivered, setPaid, setReels, setReelsTotal, updateProject } from "./actions";
import { useTransition } from "react";
import { inRevision, openRevisions } from "@/lib/revision";
import { fmt } from "@/lib/pricing";
import type { Project } from "@/lib/data";
import { toEasternLocal } from "@/lib/slots";
import { fmtDate } from "@/components/portal/Status";
import { field, tone } from "./look";
import { Select } from "@/components/ui/Select";
import { ShootPicker } from "./ShootPicker";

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
  const [deleted, doDelete, deleting] = useActionState(deleteProject.bind(null, p.id), null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const monthly = p.kind === "monthly";
  const folder = p.drive_folder_id ? `https://drive.google.com/drive/folders/${p.drive_folder_id}` : "";
  if (deleted?.ok) return <p role="status" className="rounded-3xl border border-dashed border-line px-5 py-4 text-sm text-mist">{p.address}: {deleted.message}</p>;
  return (
    <motion.form layout action={action} onChange={() => setDirty(true)}
      className="group relative rounded-3xl border border-line bg-coal/80 p-5 focus-within:z-30 has-[[aria-expanded=true]]:z-30 transition-colors hover:border-zinc-600 md:p-6">
      <span aria-hidden className={`absolute inset-y-0 left-0 w-1 rounded-l-3xl bg-gradient-to-b ${t.bar} to-transparent`} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <span className={`inline-flex items-center gap-2 rounded-full ${t.soft} px-3 py-1 text-xs ${t.text}`}>
            <span className={`size-1.5 rounded-full ${t.dot} ${status === "requested" ? "animate-pulse" : ""}`} />{t.label}
          </span>
          {monthly && <span className="ml-2 inline-flex rounded-full bg-sky-300/10 px-3 py-1 text-xs text-sky-100">🔁 Monthly</span>}
          <p className="mt-3 text-xl font-semibold leading-tight tracking-tight">{p.address}</p>
          <p className="mt-1 text-sm text-mist">{p.clients?.name} · {p.package}{p.add_ons.length ? ` + ${p.add_ons.join(", ")}` : ""}{p.price != null ? ` · ${fmt(p.price)}` : ""}{p.discount_code ? ` (${p.discount_code})` : ""}</p>
          <p className="text-xs text-mist/80">{p.clients?.email ?? "No email yet"}{p.clients?.phone ? ` · ${p.clients.phone}` : ""}</p>
          {p.access_notes && <p className="mt-2 rounded-xl bg-ink/60 px-3 py-2 text-xs text-silver">📝 {p.access_notes}</p>}
        </div>
        <div className="flex items-center gap-2">
          {notes > 0 && <a href={`/portal/projects/${p.id}`} className="rounded-full bg-ivory px-3 py-1 text-xs font-medium text-ink">{notes} change {notes === 1 ? "request" : "requests"}</a>}
          {folder && <a href={folder} target="_blank" rel="noreferrer" className="rounded-full border border-line px-3 py-1 text-xs text-mist hover:text-ivory">Drive ↗</a>}
          {monthly && <a href={`/portal/projects/${p.id}#scripts`} className="rounded-full border border-line px-3 py-1 text-xs text-mist hover:text-ivory">Scripts</a>}
          {revising && (
            <button type="submit" formAction={sendRev} disabled={sendingRev} className="rounded-full bg-orange-300/15 px-3 py-1 text-xs text-orange-100 hover:bg-orange-300/25">{sendingRev ? "Sending…" : "✓ Revision delivered"}</button>
          )}
          {p.status === "scheduled" && p.shoot_at && !p.calendar_event_id && !cal?.ok && (
            <button type="submit" formAction={addCal} disabled={adding} className="rounded-full bg-red-400/15 px-3 py-1 text-xs text-red-200 hover:bg-red-400/25">{adding ? "Adding…" : "＋ Add to my calendar"}</button>
          )}
          <a href={`/portal/projects/${p.id}`} className="rounded-full border border-line px-3 py-1 text-xs text-mist hover:text-ivory">View</a>
          <a href={`/portal/projects/${p.id}?view=client`} className="rounded-full border border-line px-3 py-1 text-xs text-mist hover:text-ivory">Client view</a>
          {confirmDelete ? (
            <span className="flex items-center gap-2 text-xs">
              <button type="submit" formAction={doDelete} disabled={deleting} className="rounded-full bg-red-500/80 px-3 py-1 font-medium text-ivory">{deleting ? "Deleting…" : "Yes, delete"}</button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="text-mist underline underline-offset-4">Keep</button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} aria-label={`Delete ${p.address}`} title="Delete project"
              className="grid size-7 place-items-center rounded-full border border-line text-mist hover:border-red-300/50 hover:text-red-200">
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
            </button>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-3 border-t border-line/70 pt-4 sm:grid-cols-2 lg:grid-cols-[10rem_1fr_1.4fr_auto] lg:items-end">
        <div><label htmlFor={`status-${p.id}`} className="mb-1 block text-xs text-mist">Status</label>
          <Select id={`status-${p.id}`} name="status" value={status} capitalize onChange={(v) => { setStatus(v); setDirty(true); }}
            options={(p.status === "requested" && !wasRevision ? ["requested", ...statuses] : statuses).filter((s) => s !== "revision" || wasRevision).map((s) => ({ value: s }))} />
          {wasRevision && <input type="hidden" name="was_revision" value="1" />}</div>
        {monthly ? <Reels p={p} /> : <div><span className="mb-1 block text-xs text-mist">Shoot date</span>
          {changing ? (
            <ShootPicker id={`shoot-${p.id}`} current={toEasternLocal(p.shoot_at)} address={p.address} pkg={p.package} large={(p.sqft ?? 0) > 4000} onPick={() => setDirty(true)} />
          ) : (
            <p className="flex items-center gap-3 py-2 text-sm">
              <span>📅 {fmtDate(p.shoot_at)}</span>
              <button type="button" onClick={() => setChanging(true)} className="text-xs text-mist underline underline-offset-4 hover:text-ivory">Change</button>
            </p>
          )}
        </div>}
        <label><span className="mb-1 block text-xs text-mist">Drive folder link</span>
          <input name="drive" defaultValue={folder} placeholder="Paste the listing's Drive folder" className={`${field} w-full`} /></label>
        <div className="flex h-10 items-center gap-3">
          {!monthly && p.status !== "delivered" && !cancelled?.ok && (confirmCancel ? (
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
      <Payment p={p} onEdit={() => setDirty(true)} />
      {deleted?.message && !deleted.ok && <p role="status" className="mt-3 text-sm text-red-300">{deleted.message}</p>}
      {cancelled?.message && <p role="status" className={`mt-3 text-sm ${cancelled.ok ? "text-silver" : "text-red-300"}`}>{cancelled.message}</p>}
      {rev?.message && <p role="status" className={`mt-3 text-sm ${rev.ok ? "text-emerald-200" : "text-red-300"}`}>{rev.message}</p>}
      {cal?.message && <p role="status" className={`mt-3 text-sm ${cal.ok ? "text-emerald-200" : "text-red-300"}`}>{cal.message}</p>}
      {state?.message && <p role="status" className={`mt-3 text-sm ${state.ok ? "text-emerald-200" : "text-red-300"}`}>{state.message}</p>}
    </motion.form>
  );
}

/** Which reel we're on this month: one dot per reel, tap + / − to move. */
function Reels({ p }: { p: Project }) {
  const [total, setTotal] = useState(p.reels_total ?? 0);
  const [done, setDone] = useState(p.reels_done ?? 0);
  const [note, setNote] = useState<{ ok: boolean; message: string } | null>(null);
  const resize = (n: number) => {
    const before = total;
    setTotal(n);
    start(async () => { const r = await setReelsTotal(p.id, n); setNote(r); if (!r.ok) setTotal(before); });
  };
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  const move = (n: number) => {
    const next = Math.max(0, Math.min(total, n));
    setDone(next);
    start(async () => setMsg(await setReels(p.id, next)));
  };
  const btn = "grid size-8 place-items-center rounded-full border border-line text-lg hover:border-ivory disabled:opacity-30";
  return (
    <div>
      <span className="mb-1 block text-xs text-mist">Reels this month</span>
      <div className="flex items-center gap-3 py-1">
        <button type="button" aria-label="One reel back" onClick={() => move(done - 1)} disabled={done <= 0 || pending} className={btn}>−</button>
        <div className="flex gap-1.5" aria-label={`${done} of ${total} reels done`}>
          {Array.from({ length: total }, (_, i) => (
            <motion.span key={i} animate={{ scale: i === done - 1 ? [1, 1.35, 1] : 1 }} className={`size-3 rounded-full ${i < done ? "bg-sky-300" : "bg-ivory/10"}`} />
          ))}
        </div>
        <button type="button" aria-label="Next reel done" onClick={() => move(done + 1)} disabled={done >= total || pending} className={btn}>＋</button>
        <span className="text-sm">{done >= total ? `All ${total} done ✓` : `${done} of ${total} done`}</span>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <button type="button" onClick={() => resize(total + 1)} disabled={pending || total >= 60} className="text-ivory underline underline-offset-4 disabled:opacity-40">+ Add a reel this month</button>
        {total > Math.max(1, done) && (
          <button type="button" onClick={() => resize(total - 1)} disabled={pending} className="text-mist underline underline-offset-4 hover:text-ivory disabled:opacity-40">Remove one</button>
        )}
      </div>
      {note && <p className={`text-xs ${note.ok ? "text-emerald-200" : "text-red-300"}`}>{note.message}</p>}
      {msg && !msg.ok && <p className="text-xs text-red-300">{msg.message}</p>}
    </div>
  );
}

/**
 * Paid switch + Wave invoice link. Unpaid delivered work is locked in the client's portal (no playing, no downloads)
 * and shows a Pay invoice button. Flipping to Paid unlocks it right away and emails the client. The invoice link is
 * saved with the row's Save button; the switch saves on its own.
 */
function Payment({ p, onEdit }: { p: Project; onEdit: () => void }) {
  const [paid, setPaidState] = useState(p.paid_at !== null);
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  const flip = () => {
    const next = !paid;
    setPaidState(next);
    start(async () => {
      const r = await setPaid(p.id, next);
      setMsg(r);
      if (!r.ok) setPaidState(!next);
    });
  };
  const delivered = p.status === "delivered" || (p.kind === "monthly" && (p.reels_done ?? 0) > 0);
  return (
    <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-line/70 pt-4">
      <div>
        <span className="mb-1 block text-xs text-mist">Invoice</span>
        <button type="button" role="switch" aria-checked={paid} onClick={flip} disabled={pending}
          className={`flex h-10 items-center gap-3 rounded-full border px-4 text-sm transition-colors disabled:opacity-60 ${paid ? "border-emerald-300/40 bg-emerald-300/10 text-emerald-100" : "border-amber-300/40 bg-amber-300/10 text-amber-100"}`}>
          <span className={`relative h-5 w-9 rounded-full transition-colors ${paid ? "bg-emerald-300/80" : "bg-ivory/15"}`}>
            <span className={`absolute top-0.5 size-4 rounded-full bg-ivory transition-all ${paid ? "left-[1.125rem]" : "left-0.5"}`} />
          </span>
          {pending ? "Saving…" : paid ? "Paid · files open" : delivered ? "Unpaid · locked" : "Unpaid · locks on delivery"}
        </button>
      </div>
      <label className="w-32"><span className="mb-1 block text-xs text-mist">Amount (Stripe)</span>
        <input name="price" defaultValue={p.price ?? ""} placeholder="$325" inputMode="numeric" className={`${field} w-full`} /></label>
      <label className="min-w-[16rem] flex-1"><span className="mb-1 block text-xs text-mist">Wave invoice link (used when there&apos;s no amount)</span>
        <input name="invoice" defaultValue={p.invoice_url ?? ""} onChange={onEdit} placeholder="https://… from Wave" inputMode="url" className={`${field} w-full`} /></label>
      <CopyLink id={p.id} />
      {msg && <p role="status" className={`w-full text-sm ${msg.ok ? "text-emerald-200" : "text-red-300"}`}>{msg.message}</p>}
    </div>
  );
}

/** Copies the client's direct link to this project (for Drew's own emails). Signed-out clients sign in, then land here. */
export function CopyLink({ id, small }: { id: string; small?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const url = `${window.location.origin}/portal/projects/${id}`;
    try { await navigator.clipboard.writeText(url); } catch { window.prompt("Copy this link", url); return; }
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button type="button" onClick={copy} className={small ? "text-xs text-mist underline underline-offset-4 hover:text-ivory" : "h-10 rounded-full border border-line px-4 text-sm text-mist hover:border-ivory hover:text-ivory"}>
      {copied ? "Copied ✓" : "🔗 Copy client link"}
    </button>
  );
}
