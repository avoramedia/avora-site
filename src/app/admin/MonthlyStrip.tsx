"use client";
import { useActionState } from "react";
import { startMonth } from "./actions";

type Item = { id: string; name: string; reels: number; used: number; total: number; month: string; started: boolean };

/** Clients on a monthly plan: this month's reel progress, or a button to open the month. */
export function MonthlyStrip({ items }: { items: Item[] }) {
  return (
    <section className="mt-10">
      <h2 className="flex items-center gap-3 text-sm text-mist"><span className="size-2 rounded-full bg-sky-300" /><span className="text-ivory">Monthly clients</span> · {items.length}</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map((it) => <Card key={it.id} it={it} />)}</div>
    </section>
  );
}

function Card({ it }: { it: Item }) {
  const [state, action, pending] = useActionState(startMonth.bind(null, it.id), null);
  const started = it.started || state?.ok;
  return (
    <div className="rounded-3xl border border-line bg-coal/70 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <a href={`/portal?as=${it.id}`} className="truncate font-semibold hover:underline">{it.name}</a>
        <p className="shrink-0 text-xs text-mist">{it.reels} reels/mo</p>
      </div>
      {started ? (
        <>
          <div className="mt-4 flex gap-1.5" aria-label={`${it.used} of ${it.total} reels this ${it.month}`}>
            {Array.from({ length: it.total }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < it.used ? "bg-sky-300" : "bg-ivory/10"}`} />)}
          </div>
          <p className="mt-3 text-xs text-mist">{it.used} of {it.total} reels this {it.month}{it.used < it.total ? ` · ${it.total - it.used} to go` : " · all done ✓"}</p>
        </>
      ) : (
        <form action={action} className="mt-4">
          <button disabled={pending} className="press w-full rounded-full bg-ivory py-2.5 text-sm font-medium text-ink disabled:opacity-60">{pending ? "Starting…" : `Start ${it.month}`}</button>
          <p className="mt-2 text-xs text-mist">Creates the {it.month} project with a Drive folder per reel.</p>
        </form>
      )}
      {state?.message && <p role="status" className={`mt-2 text-xs ${state.ok ? "text-silver" : "text-red-300"}`}>{state.message}</p>}
    </div>
  );
}
