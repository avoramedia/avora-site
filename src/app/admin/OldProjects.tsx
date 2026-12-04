"use client";
import { useActionState } from "react";
import { linkFolders } from "./actions";
import type { Unlinked } from "@/lib/drive";

const input = "rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-silver";

/** Old delivery folders in Drive that aren't in the portal yet, grouped by client folder when there is one. */
export function OldProjects({ folders }: { folders: Unlinked[] }) {
  const groups = new Map<string, Unlinked[]>();
  for (const f of folders) { const k = f.group ?? ""; groups.set(k, [...(groups.get(k) ?? []), f]); }
  return (
    <details className="rounded-3xl border border-line bg-coal/60 p-5" open={folders.length > 0}>
      <summary className="cursor-pointer text-sm">🗂️ Old projects in Drive · {folders.length} not linked yet</summary>
      <p className="mt-3 max-w-2xl text-sm text-mist">Folders inside Avora Deliveries that aren&apos;t in the portal yet. Link them to a client and they show up as delivered in that client&apos;s portal. The email can wait: add it under Clients when you&apos;re ready. No emails are sent.</p>
      <div className="mt-6 space-y-6">
        {[...groups].map(([group, list]) => <Group key={group || "loose"} group={group} list={list} />)}
        {!folders.length && <p className="text-sm text-mist">Everything in Drive is linked.</p>}
      </div>
    </details>
  );
}

function Group({ group, list }: { group: string; list: Unlinked[] }) {
  if (!group) return <>{list.map((f) => <One key={f.id} f={f} />)}</>;
  return <Batch group={group} list={list} />;
}

/** A client folder (e.g. "Jody Buck") with one folder per address: link them all at once. */
function Batch({ group, list }: { group: string; list: Unlinked[] }) {
  const [state, action, pending] = useActionState(linkFolders, null);
  if (state?.ok) return <p className="rounded-xl border border-line p-4 text-sm text-silver">{state.message}</p>;
  return (
    <form action={action} className="rounded-xl border border-line bg-coal p-4">
      <p className="font-semibold">{group} <span className="text-sm font-normal text-mist">· {list.length} folders</span></p>
      <div className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_auto]">
        <input name="name" defaultValue={group} placeholder="Client name" aria-label={`Client name for ${group}`} className={input} required />
        <input name="email" type="email" placeholder="Client email (optional)" aria-label={`Client email for ${group}`} className={input} />
        <button disabled={pending} className="rounded-full bg-ivory px-5 py-2 text-sm font-medium text-ink disabled:opacity-60">{pending ? "Linking…" : `Link all ${list.length}`}</button>
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer text-xs text-mist">Check addresses</summary>
        <div className="mt-2 grid gap-2 md:grid-cols-2">
          {list.map((f) => (
            <label key={f.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="folder" value={f.id} defaultChecked className="accent-ivory" />
              <input name={`address:${f.id}`} defaultValue={f.name} aria-label={`Address for ${f.name}`} className={`${input} flex-1`} />
            </label>
          ))}
        </div>
      </details>
      {state?.message && <p className="mt-2 text-sm text-red-300">{state.message}</p>}
    </form>
  );
}

function One({ f }: { f: Unlinked }) {
  const [state, action, pending] = useActionState(linkFolders, null);
  if (state?.ok) return <p className="text-sm text-silver">{state.message}</p>;
  return (
    <form action={action} className="grid gap-2 rounded-xl border border-line bg-coal p-4 md:grid-cols-[1.2fr_1fr_1fr_auto]">
      <input type="hidden" name="folder" value={f.id} />
      <input name={`address:${f.id}`} defaultValue={f.name} aria-label={`Address for ${f.name}`} className={input} />
      <input name="name" placeholder="Client name" aria-label={`Client name for ${f.name}`} className={input} required />
      <input name="email" type="email" placeholder="Client email (optional)" aria-label={`Client email for ${f.name}`} className={input} />
      <button disabled={pending} className="rounded-full bg-ivory px-5 py-2 text-sm font-medium text-ink disabled:opacity-60">{pending ? "…" : "Link"}</button>
      {state?.message && <p className="text-sm text-red-300 md:col-span-4">{state.message}</p>}
    </form>
  );
}
