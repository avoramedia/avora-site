"use client";
import { useActionState, useState } from "react";
import { createBooking } from "./actions";
import type { Day } from "@/lib/slots";
import type { BookCategory } from "@/content/site";

const field = "w-full rounded-xl border border-line bg-coal px-4 py-3.5 text-base outline-none transition-colors focus:border-silver";

export function BookingForm({ menu, days, initialType, initialOption, sizes }: { menu: BookCategory[]; days: Day[]; initialType: string; initialOption: string; sizes: string[] }) {
  const [state, action, pending] = useActionState(createBooking, null);
  const [type, setType] = useState(initialType);
  const cat = menu.find((c) => c.key === type);
  const [option, setOption] = useState(initialOption || cat?.options[0]?.name || "");
  const [day, setDay] = useState(days[0]?.key ?? "");
  const [slot, setSlot] = useState("");
  const current = days.find((d) => d.key === day);
  const chosen = cat?.options.find((o) => o.name === option);

  const pickType = (c: BookCategory) => { setType(c.key); setOption(c.options[0].name); setSlot(""); };
  const ready = !!cat && !!chosen && (!cat.needsShoot || !!slot);
  const step = (n: number) => (cat && !cat.needsShoot && n > 2 ? n - 1 : n);

  if (state?.ok) {
    return (
      <div className="mt-12 rounded-2xl border border-silver/50 bg-coal p-8 md:p-12">
        <h2 className="display text-4xl md:text-5xl">You&apos;re <em>booked.</em></h2>
        <p className="mt-4 max-w-xl text-ivory/80">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action} className="mt-12 space-y-14">
      <fieldset className="min-w-0">
        <legend className="text-lg">1. What are we creating?</legend>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {menu.map((c) => (
            <label key={c.key} className={`cursor-pointer rounded-2xl border p-5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-silver ${type === c.key ? "border-silver bg-coal" : "border-line hover:border-mist"}`}>
              <input type="radio" name="type" value={c.key} checked={type === c.key} onChange={() => pickType(c)} className="sr-only" />
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-xl font-semibold">{c.title}</span>
                <span className="whitespace-nowrap text-sm text-silver">from {c.options[0].price}</span>
              </span>
              <span className="mt-1 block text-sm text-mist">{c.blurb}</span>
            </label>
          ))}
        </div>

        {cat && (
          <div className="mt-6 rounded-2xl border border-line bg-coal p-5 md:p-6">
            <label htmlFor="package" className="mb-2 block text-sm text-mist">{cat.key === "real-estate" ? "House tour" : cat.key === "plans" ? "Plan" : "Option"}</label>
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <select id="package" name="package" value={option} onChange={(e) => setOption(e.target.value)} className={`${field} md:flex-1`}>
                {cat.options.map((o) => <option key={o.name} value={o.name}>{o.name} · {o.price}</option>)}
              </select>
              {chosen && <p className="display text-4xl md:w-48 md:text-right">{chosen.price}</p>}
            </div>
            {cat.note && <p className="mt-3 text-sm text-mist">{cat.note}</p>}
          </div>
        )}
      </fieldset>

      {cat?.needsShoot && (
        <fieldset className="min-w-0">
          <legend className="text-lg">2. Date and time <span className="text-sm text-mist">(Eastern)</span></legend>
          {days.length === 0 ? <p className="mt-4 text-mist">No open times right now. Email drew@avoramedia.co.</p> : (
            <>
              <div className="mt-4 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
                {days.map((d) => (
                  <button type="button" key={d.key} onClick={() => { setDay(d.key); setSlot(""); }}
                    className={`shrink-0 rounded-xl border px-4 py-3 text-sm transition-colors ${day === d.key ? "border-silver bg-coal text-ivory" : "border-line text-mist hover:border-mist"}`}>{d.label}</button>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
                {current?.slots.map((s) => (
                  <button type="button" key={s.iso} disabled={!s.open} onClick={() => setSlot(s.iso)}
                    className={`rounded-xl border px-4 py-3 text-sm transition-colors disabled:cursor-not-allowed disabled:border-line/50 disabled:text-mist/40 disabled:line-through ${slot === s.iso ? "border-ivory bg-ivory text-ink" : "border-line hover:border-mist"}`}>{s.label}</button>
                ))}
              </div>
            </>
          )}
          <input type="hidden" name="slot" value={slot} />
        </fieldset>
      )}

      {cat && (
        <fieldset className="grid min-w-0 gap-4 md:grid-cols-2">
          <legend className="mb-4 text-lg">{step(3)}. {cat.needsShoot ? (cat.askSize ? "Property and contact" : "Location and contact") : "Your details"}</legend>
          {cat.needsShoot && (
            <div className={cat.askSize ? "md:col-span-2" : "md:col-span-2"}>
              <label htmlFor="address" className="mb-2 block text-sm text-mist">{cat.askSize ? "Property address" : "Where are we shooting?"}</label>
              <input id="address" name="address" required autoComplete="street-address" placeholder={cat.askSize ? "" : "Business name and address"} className={field} />
            </div>
          )}
          {cat.askSize && (
            <div><label htmlFor="size" className="mb-2 block text-sm text-mist">Home size</label>
              <select id="size" name="size" className={field}>{sizes.map((s) => <option key={s}>{s}</option>)}</select></div>
          )}
          <div><label htmlFor="name" className="mb-2 block text-sm text-mist">Your name</label><input id="name" name="name" required autoComplete="name" className={field} /></div>
          <div><label htmlFor="email" className="mb-2 block text-sm text-mist">Email</label><input id="email" name="email" type="email" required autoComplete="email" className={field} /></div>
          <div><label htmlFor="phone" className="mb-2 block text-sm text-mist">Phone</label><input id="phone" name="phone" type="tel" autoComplete="tel" className={field} /></div>
          <div className={cat.askSize ? "" : "md:col-span-2"}><label htmlFor="brokerage" className="mb-2 block text-sm text-mist">{cat.askSize ? "Brokerage (optional)" : "Business or brokerage (optional)"}</label><input id="brokerage" name="brokerage" autoComplete="organization" className={field} /></div>
          <div className="md:col-span-2"><label htmlFor="notes" className="mb-2 block text-sm text-mist">{cat.askSize ? "Access notes (lockbox, gate code, pets)" : "Anything we should know?"}</label><textarea id="notes" name="notes" rows={3} className={field} /></div>
        </fieldset>
      )}

      <div className="flex flex-col gap-4 border-t border-line pt-8 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-mist">{chosen ? `${chosen.name} · ${chosen.price}` : "Choose what you'd like to book."}</p>
        <button disabled={pending || !ready} className="press shine rounded-full bg-ivory px-10 py-4 text-sm font-medium text-ink disabled:pointer-events-none disabled:opacity-40">
          {pending ? "Booking…" : !cat ? "Choose a type to continue" : !ready ? "Pick a time to continue" : cat.needsShoot ? "Confirm booking" : "Send request"}
        </button>
      </div>
      {state && !state.ok && <p role="alert" className="text-red-300">{state.message}</p>}
    </form>
  );
}
