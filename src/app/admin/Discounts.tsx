"use client";
import { useActionState, useState, useTransition } from "react";
import { createCode, deleteCode, setCodeActive } from "./actions";
import { codeLabel, easternToday, type DiscountCode } from "@/lib/pricing";

const small = "rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-silver";

/** Discount codes: make one, pause it, or delete it. Clients type the code when they book. */
export function Discounts({ codes }: { codes: DiscountCode[] | null }) {
  const [state, action, pending] = useActionState(createCode, null);
  const [kind, setKind] = useState("percent");
  const live = codes?.filter((c) => c.active).length ?? 0;
  return (
    <details className="rounded-3xl border border-line bg-coal/60 p-5">
      <summary className="cursor-pointer text-sm">🏷️ Discount codes{codes ? ` · ${live} active` : ""}</summary>
      {codes === null && <p className="mt-3 text-sm text-amber-200">Run the pricing SQL in Supabase to turn codes on (I sent it in the chat).</p>}
      <form action={action} className="mt-4 flex flex-wrap items-end gap-2">
        <label className="text-xs text-mist">Code<input name="code" required placeholder="SPRING25" className={`mt-1 block w-36 uppercase ${small}`} /></label>
        <label className="text-xs text-mist">Type
          <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)} className={`mt-1 block ${small}`}>
            <option value="percent">% off</option><option value="amount">$ off</option>
          </select></label>
        <label className="text-xs text-mist">{kind === "percent" ? "Percent" : "Dollars"}<input name="value" required inputMode="numeric" placeholder={kind === "percent" ? "10" : "50"} className={`mt-1 block w-20 ${small}`} /></label>
        <label className="text-xs text-mist">Last day (optional)<input name="expires" type="date" min={easternToday()} className={`mt-1 block ${small}`} /></label>
        <label className="text-xs text-mist">Max uses (optional)<input name="max" inputMode="numeric" placeholder="∞" className={`mt-1 block w-20 ${small}`} /></label>
        <button disabled={pending} className="rounded-full bg-ivory px-4 py-2 text-sm font-medium text-ink disabled:opacity-60">{pending ? "…" : "Create"}</button>
        {state?.message && <p role="status" className={`w-full text-sm ${state.ok ? "text-silver" : "text-red-300"}`}>{state.message}</p>}
      </form>
      <div className="mt-5 space-y-2">
        {codes?.map((c) => <CodeRow key={c.code} c={c} />)}
        {codes?.length === 0 && <p className="text-sm text-mist">No codes yet.</p>}
      </div>
    </details>
  );
}

function CodeRow({ c }: { c: DiscountCode }) {
  const [busy, start] = useTransition();
  const today = easternToday();
  const done = (c.expires_on && c.expires_on < today) || (c.max_uses != null && c.uses >= c.max_uses);
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-line bg-coal p-3 text-sm ${busy ? "opacity-60" : ""}`}>
      <span className="font-mono font-semibold">{c.code}</span>
      <span>{codeLabel(c)}</span>
      <span className="text-mist">Used {c.uses}{c.max_uses != null ? ` of ${c.max_uses}` : ""}{c.expires_on ? ` · last day ${c.expires_on}` : ""}</span>
      <span className={`rounded-full px-2.5 py-0.5 text-xs ${!c.active ? "bg-line text-mist" : done ? "bg-amber-300/10 text-amber-100" : "bg-emerald-300/10 text-emerald-200"}`}>{!c.active ? "Paused" : done ? "Finished" : "Active"}</span>
      <span className="ml-auto flex gap-3 text-xs">
        <button type="button" onClick={() => start(() => setCodeActive(c.code, !c.active))} className="underline underline-offset-4">{c.active ? "Pause" : "Turn on"}</button>
        <button type="button" onClick={() => start(() => deleteCode(c.code))} className="text-red-300 underline underline-offset-4">Delete</button>
      </span>
    </div>
  );
}
