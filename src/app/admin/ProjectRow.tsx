"use client";
import { useActionState, useEffect, useState } from "react";
import { updateProject } from "./actions";
import type { Project } from "@/lib/data";
import { toEasternLocal } from "@/lib/slots";
import { fmtDate } from "@/components/portal/Status";

const statuses = ["requested", "scheduled", "shot", "editing", "delivered", "cancelled"];

export function ProjectRow({ p }: { p: Project }) {
  const [state, action, pending] = useActionState(updateProject.bind(null, p.id), null);
  const [changing, setChanging] = useState(!p.shoot_at);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { if (state?.ok) setDirty(false); }, [state]);
  const input = "rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-silver";
  return (
    <form action={action} onChange={() => setDirty(true)} className="grid gap-4 rounded-2xl border border-line bg-coal p-5 md:grid-cols-12 md:items-end">
      <div className="md:col-span-3">
        <p className="text-lg leading-tight">{p.address}</p>
        <p className="mt-1 text-sm text-mist">{p.clients?.name} · {p.package}{p.add_ons.length ? ` + ${p.add_ons.join(", ")}` : ""}</p>
        <p className="text-xs text-mist">{p.clients?.email ?? "No email yet"}{p.clients?.phone ? ` · ${p.clients.phone}` : ""}</p>
        {p.access_notes && <p className="mt-1 text-xs text-silver">Notes: {p.access_notes}</p>}
        {!!p.revision_requests?.length && <a href={`/portal/projects/${p.id}`} className="mt-2 inline-block rounded-full bg-ivory/10 px-3 py-1 text-xs text-ivory">{p.revision_requests.length} change {p.revision_requests.length === 1 ? "request" : "requests"}</a>}
      </div>
      <label className="md:col-span-2"><span className="mb-1 block text-xs text-mist">Status</span>
        <select name="status" defaultValue={p.status} className={`${input} w-full capitalize`}>{statuses.map((s) => <option key={s}>{s}</option>)}</select></label>
      <div className="md:col-span-2"><span className="mb-1 block text-xs text-mist">Shoot date</span>
        {changing ? (
          <input type="datetime-local" name="shoot_at" aria-label="Shoot date" defaultValue={toEasternLocal(p.shoot_at)} className={`${input} w-full`} />
        ) : (
          <p className="flex items-center gap-3 py-2 text-sm">
            <span>{fmtDate(p.shoot_at)}</span>
            <button type="button" onClick={() => setChanging(true)} className="text-xs text-mist underline underline-offset-4 hover:text-ivory">Change</button>
          </p>
        )}
      </div>
      <label className="md:col-span-3"><span className="mb-1 block text-xs text-mist">Drive folder link</span>
        <input name="drive" defaultValue={p.drive_folder_id ? `https://drive.google.com/drive/folders/${p.drive_folder_id}` : ""} placeholder="Paste the listing's Drive folder" className={`${input} w-full`} /></label>
      <div className="flex items-center gap-3 md:col-span-2">
        {(dirty || pending) && <button disabled={pending} className="rounded-full bg-ivory px-5 py-2 text-sm font-medium text-ink disabled:opacity-60">{pending ? "Saving…" : "Save"}</button>}
        <a href={`/portal/projects/${p.id}`} className="text-sm text-mist hover:text-ivory">View</a>
      </div>
      {state?.message && <p role="status" className={`md:col-span-12 text-sm ${state.ok ? "text-silver" : "text-red-300"}`}>{state.message}</p>}
    </form>
  );
}
