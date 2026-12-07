"use client";
import { useActionState, useState } from "react";
import { updateClientEmail, updatePlan, updatePrices } from "./actions";
import { bookingMenu } from "@/content/site";
import { easternToday } from "@/lib/pricing";
import { planUsage } from "@/lib/plan";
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
    <div className="grid items-center gap-2 rounded-xl border border-line bg-coal p-3 md:grid-cols-[14rem_1fr]">
      <p className="flex flex-wrap items-center gap-x-3 text-sm">{c.name} <span className="text-mist">· {c.projects.length} {c.projects.length === 1 ? "project" : "projects"}</span>
        <a href={`/portal?as=${c.id}`} className="text-xs text-sky-200 underline underline-offset-4">View as client</a></p>
      <form action={action} className="flex flex-wrap items-center gap-2">
        <input name="email" type="email" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Add email" aria-label={`Email for ${c.name}`} className={input} />
        {(dirty || pending) && <button disabled={pending} className="rounded-full bg-ivory px-4 py-2 text-sm font-medium text-ink disabled:opacity-60">{pending ? "…" : "Save"}</button>}
        {state?.message && <p className={`w-full text-sm ${state.ok ? "text-silver" : "text-red-300"}`}>{state.message}</p>}
      </form>
      <Plan c={c} />
      <Prices c={c} />
    </div>
  );
}

/** Monthly plan: reels per month (empty = not on a plan) and when it started. */
function Plan({ c }: { c: ClientRow }) {
  const [state, action, pending] = useActionState(updatePlan.bind(null, c.id), null);
  const [reels, setReels] = useState(c.monthly_reels ? String(c.monthly_reels) : "");
  const [since, setSince] = useState(c.plan_since ?? "");
  const dirty = reels !== (c.monthly_reels ? String(c.monthly_reels) : "") || since !== (c.plan_since ?? "");
  const u = planUsage(c, c.projects);
  const small = "rounded-lg border border-line bg-ink px-2 py-1.5 outline-none focus:border-silver";
  return (
    <form action={action} className="flex flex-wrap items-center gap-2 text-xs md:col-start-2">
      <span className="text-mist">🔁 Monthly plan</span>
      <input name="reels" inputMode="numeric" value={reels} onChange={(e) => setReels(e.target.value.replace(/\D/g, ""))} placeholder="Reels/mo"
        aria-label={`Reels per month for ${c.name}`} className={`w-24 ${small}`} />
      {reels && <input name="since" type="date" value={since} onChange={(e) => setSince(e.target.value)} aria-label={`Plan start for ${c.name}`} className={small} />}
      {(dirty || pending) && <button disabled={pending} className="rounded-full bg-ivory px-3 py-1.5 font-medium text-ink disabled:opacity-60">{pending ? "…" : reels ? "Save plan" : "End plan"}</button>}
      {!dirty && c.monthly_reels ? <span className="rounded-full bg-sky-300/10 px-2.5 py-1 text-sky-100">{u.used}/{u.total} reels this {u.month}</span> : null}
      {state?.message && <span role="status" className={state.ok ? "text-silver" : "text-red-300"}>{state.message}</span>}
    </form>
  );
}

/** Grandfathered pricing: this client's own price per package (blank = standard), until a last day (blank = no end). */
function Prices({ c }: { c: ClientRow }) {
  const [state, action, pending] = useActionState(updatePrices.bind(null, c.id), null);
  const [dirty, setDirty] = useState(false);
  const mine = c.custom_prices ?? {};
  const n = Object.keys(mine).length;
  const ended = !!c.prices_until && c.prices_until < easternToday();
  const small = "rounded-lg border border-line bg-ink px-2 py-1.5 outline-none focus:border-silver";
  return (
    <details className="text-xs md:col-start-2">
      <summary className="cursor-pointer text-mist">💲 Client pricing{n ? <span className={ended ? " text-amber-200" : " text-emerald-200"}> · {n} custom {n === 1 ? "price" : "prices"}{c.prices_until ? `${ended ? ", ended" : ", until"} ${c.prices_until}` : ""}</span> : " · standard"}</summary>
      <form action={(f) => { setDirty(false); action(f); }} onChange={() => setDirty(true)} className="mt-3 space-y-3">
        <p className="text-mist">Leave a box blank for the standard price. {c.name} sees these prices when signed in and booking.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {bookingMenu.filter((g) => g.needsShoot).flatMap((g) => g.options).filter((o) => !o.inquiry).map((o) => (
            <label key={o.name} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2">
              <span>{o.name} <span className="text-mist">({o.price})</span></span>
              <span className="flex items-center gap-1">$<input name={`p:${o.name}`} inputMode="numeric" defaultValue={mine[o.name] ?? ""} placeholder={o.price.replace("$", "")} aria-label={`${c.name} price for ${o.name}`} className={`w-20 ${small}`} /></span>
            </label>
          ))}
        </div>
        <label className="flex flex-wrap items-center gap-2"><span className="text-mist">Last day for these prices (optional)</span>
          <input name="until" type="date" defaultValue={c.prices_until ?? ""} className={small} /></label>
        <div className="flex items-center gap-3">
          {(dirty || pending) && <button disabled={pending} className="rounded-full bg-ivory px-3 py-1.5 font-medium text-ink disabled:opacity-60">{pending ? "…" : "Save prices"}</button>}
          {state?.message && <span role="status" className={state.ok ? "text-silver" : "text-red-300"}>{state.message}</span>}
        </div>
      </form>
    </details>
  );
}
