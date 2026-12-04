"use client";
import { useActionState, useState } from "react";
import { updateClientEmail } from "./actions";
import type { ClientRow } from "@/lib/data";

const input = "min-w-0 flex-1 rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-silver";

/** Clients and their sign-in emails. Add one later or change it any time. */
export function Clients({ clients }: { clients: ClientRow[] }) {
  const missing = clients.filter((c) => !c.email).length;
  return (
    <details className="rounded-3xl border border-line bg-coal/60 p-5" open={missing > 0}>
      <summary className="cursor-pointer text-sm">👥 Clients · {clients.length}{missing ? ` · ${missing} without an email` : ""}</summary>
      <p className="mt-3 max-w-2xl text-sm text-mist">A client signs in with the email here. Changing it moves their portal to the new address. Adding it sends nothing; tell them to sign in at avoramedia.co/portal.</p>
      <div className="mt-5 space-y-2">
        {clients.map((c) => <Row key={c.id} c={c} />)}
        {!clients.length && <p className="text-sm text-mist">No clients yet.</p>}
      </div>
    </details>
  );
}

function Row({ c }: { c: ClientRow }) {
  const [state, action, pending] = useActionState(updateClientEmail.bind(null, c.id), null);
  const [value, setValue] = useState(c.email ?? "");
  const dirty = value.trim().toLowerCase() !== (c.email ?? "");
  return (
    <form action={action} className="grid items-center gap-2 rounded-xl border border-line bg-coal p-3 md:grid-cols-[14rem_1fr]">
      <p className="flex flex-wrap items-center gap-x-3 text-sm">{c.name} <span className="text-mist">· {c.projects.length} {c.projects.length === 1 ? "project" : "projects"}</span>
        <a href={`/portal?as=${c.id}`} className="text-xs text-sky-200 underline underline-offset-4">View as client</a></p>
      <div className="flex items-center gap-2">
        <input name="email" type="email" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Add email" aria-label={`Email for ${c.name}`} className={input} />
        {(dirty || pending) && <button disabled={pending} className="rounded-full bg-ivory px-4 py-2 text-sm font-medium text-ink disabled:opacity-60">{pending ? "…" : "Save"}</button>}
      </div>
      {state?.message && <p className={`text-sm md:col-start-2 ${state.ok ? "text-silver" : "text-red-300"}`}>{state.message}</p>}
    </form>
  );
}
