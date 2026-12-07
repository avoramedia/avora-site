"use client";
import { useActionState, useEffect, useState } from "react";
import { createBooking } from "./actions";
import { DatePicker } from "./DatePicker";
import { AddToCalendar } from "./AddToCalendar";
import { AddressInput } from "./AddressInput";
import { Select } from "@/components/ui/Select";
import type { Day } from "@/lib/slots";
import type { BookCategory } from "@/content/site";

const field = "w-full rounded-xl border border-line bg-coal px-4 py-3.5 text-base outline-none transition-colors focus:border-silver";

export type Me = { name: string; email: string; phone: string; brokerage: string };

export function BookingForm({ menu, initialType, initialOption, me = null }: { menu: BookCategory[]; initialType: string; initialOption: string; sizes?: string[]; me?: Me | null }) {
  const [state, action, pending] = useActionState(createBooking, null);
  const [type, setType] = useState(initialType);
  const cat = menu.find((c) => c.key === type);
  const [option, setOption] = useState(initialOption || cat?.options[0]?.name || "");
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [days, setDays] = useState<Day[] | null>(null);
  const [found, setFound] = useState(true);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState("");
  const large = false; // home size question removed (Drew, 2026-12-07)

  // Open times depend on where the shoot is and how long it runs, so they're fetched once the address is in.
  useEffect(() => {
    if (!cat?.needsShoot || !option || address.trim().length < 6) { setDays(null); return; }
    let live = true;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const url = `/api/slots?${new URLSearchParams({ address, package: option, large: large ? "1" : "0", ...(coords ? { lat: String(coords.lat), lon: String(coords.lon) } : {}) })}`;
        // One quiet retry: a hiccup on the server shouldn't read as "fully booked".
        const get = async () => { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); return (await r.json()) as { days: Day[]; found: boolean }; };
        const j = await get().catch(() => new Promise((ok) => setTimeout(ok, 800)).then(get));
        setFailed(false);
        if (!live) return;
        setDays(j.days); setFound(j.found);
        setDay((d) => (j.days.some((x) => x.key === d) ? d : j.days[0]?.key ?? ""));
        setSlot((s) => (j.days.some((x) => x.slots.some((y) => y.iso === s)) ? s : ""));
      } catch { if (live) { setDays([]); setFailed(true); } }
      finally { if (live) setLoading(false); }
    }, 600);
    return () => { live = false; clearTimeout(t); };
  }, [cat?.needsShoot, option, address, large, coords, retry]);
  const chosen = cat?.options.find((o) => o.name === option);

  const pickType = (c: BookCategory) => { setType(c.key); setOption(c.options[0].name); setSlot(""); };
  const ready = !!cat && !!chosen && (!cat.needsShoot || !!slot);

  if (state?.ok) {
    return (
      <div className="mt-12 rounded-2xl border border-silver/50 bg-coal p-8 md:p-12">
        <h2 className="display text-4xl md:text-5xl">{state.event ? <>You&apos;re <em>booked.</em></> : <>Request <em>sent.</em></>}</h2>
        <p className="mt-4 max-w-xl text-ivory/80">{state.message}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="/portal" className="press shine rounded-full bg-ivory px-6 py-3 text-sm font-medium text-ink">View my portal</a>
          {state.event && <AddToCalendar e={state.event} />}
        </div>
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
                <span className="whitespace-nowrap text-sm text-silver">{c.options[0].price.startsWith("Starting at") ? c.options[0].price.replace("Starting at", "from") : `from ${c.options[0].price}`}</span>
              </span>
              <span className="mt-1 block text-sm text-mist">{c.blurb}</span>
            </label>
          ))}
        </div>

        {cat && (
          <div className="mt-6 rounded-2xl border border-line bg-coal p-5 md:p-6">
            <label htmlFor="package" className="mb-2 block text-sm text-mist">{cat.key === "real-estate" ? "House tour" : cat.key === "plans" ? "Plan" : "Option"}</label>
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <Select id="package" name="package" value={option} onChange={setOption} size="lg" className="md:flex-1"
                options={cat.options.map((o) => ({ value: o.name, label: o.name, hint: o.price }))} />
              {chosen && <Price text={chosen.price} />}
            </div>
            {cat.note && <p className="mt-3 text-sm text-mist">{cat.note}</p>}
          </div>
        )}
      </fieldset>

      {cat?.needsShoot && (
        <fieldset className="grid min-w-0 gap-4 md:grid-cols-3">
          <legend className="mb-4 text-lg">2. {cat.askSize ? "Where's the property?" : "Where are we shooting?"}</legend>
          <div className="md:col-span-3">
            <AddressInput label={cat.askSize ? "Property address" : "Business address"} value={address} onChange={setAddress} onPick={(s) => setCoords(s?.lat != null && s.lon != null ? { lat: s.lat, lon: s.lon } : null)} />
            {coords && <><input type="hidden" name="lat" value={coords.lat} /><input type="hidden" name="lon" value={coords.lon} /></>}
          </div>
        </fieldset>
      )}

      {cat?.needsShoot && (
        <fieldset className="min-w-0">
          <legend className="text-lg">3. Date and time <span className="text-sm text-mist">(Eastern)</span></legend>
          {address.trim().length < 6 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-line p-6 text-mist">Enter the address above and we&apos;ll show the times that work with the schedule, travel included.</p>
          ) : days === null || (loading && !days.length) ? (
            <p className="mt-4 rounded-2xl border border-line p-6 text-mist" role="status">Finding times that fit…</p>
          ) : failed ? (
            <p className="mt-4 text-mist">We couldn&apos;t load times just now. <button type="button" onClick={() => setRetry((n) => n + 1)} className="underline underline-offset-4 hover:text-ivory">Try again</button></p>
          ) : days.length === 0 ? (
            <p className="mt-4 text-mist">No open times in the next few weeks. Email drew@avoramedia.co and we&apos;ll fit you in.</p>
          ) : (
            <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
              {!found && <p className="mt-3 text-sm text-mist">We couldn&apos;t pin that address exactly, so these times include a standard drive allowance.</p>}
              <DatePicker days={days} day={day} slot={slot} onDay={(k) => { setDay(k); setSlot(""); }} onSlot={setSlot} />
            </div>
          )}
          <input type="hidden" name="slot" value={slot} />
        </fieldset>
      )}

      {cat && (
        <fieldset className="grid min-w-0 gap-4 md:grid-cols-2">
          <legend className="mb-4 text-lg">{cat.needsShoot ? 4 : 2}. Your details</legend>
          {me && <p className="-mt-2 text-sm text-emerald-300 md:col-span-2">✓ Filled in from your client account. Change anything that&apos;s different this time.</p>}
          <div><label htmlFor="name" className="mb-2 block text-sm text-mist">Your name</label><input id="name" name="name" required autoComplete="name" defaultValue={me?.name} className={field} /></div>
          <div><label htmlFor="email" className="mb-2 block text-sm text-mist">Email</label><input id="email" name="email" type="email" required autoComplete="email" defaultValue={me?.email} className={field} /></div>
          <div><label htmlFor="phone" className="mb-2 block text-sm text-mist">Phone</label><input id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={me?.phone} className={field} /></div>
          <div className={cat.askSize ? "" : "md:col-span-2"}><label htmlFor="brokerage" className="mb-2 block text-sm text-mist">{cat.askSize ? "Brokerage (optional)" : "Business or brokerage (optional)"}</label><input id="brokerage" name="brokerage" autoComplete="organization" defaultValue={me?.brokerage} className={field} /></div>
          <div className="md:col-span-2"><label htmlFor="notes" className="mb-2 block text-sm text-mist">{cat.askSize ? "Access notes (lockbox, gate code, pets)" : "Anything we should know?"}</label><textarea id="notes" name="notes" rows={3} className={field} /></div>
        </fieldset>
      )}

      <div className="flex flex-col gap-4 border-t border-line pt-8 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-mist">{chosen ? `${chosen.name} · ${chosen.price}` : "Choose what you'd like to book."}</p>
        <button disabled={pending || !ready} className="press shine rounded-full bg-ivory px-10 py-4 text-sm font-medium text-ink disabled:pointer-events-none disabled:opacity-40">
          {pending ? "Booking…" : !cat ? "Choose a type to continue" : !ready ? (address.trim().length < 6 ? "Add the address to continue" : "Pick a time to continue") : cat.needsShoot ? "Confirm booking" : "Send request"}
        </button>
      </div>
      {state && !state.ok && <p role="alert" className="text-red-300">{state.message}</p>}
    </form>
  );
}

/** "Starting at $1,000/mo" → small "Starting at" over a big "$1,000" with a small "/mo", so it fits the box. */
function Price({ text }: { text: string }) {
  const from = text.startsWith("Starting at");
  const rest = from ? text.replace("Starting at", "").trim() : text;
  const [, amount, per] = rest.match(/^(.*?)(\/\w+)?$/) ?? [, rest, ""];
  return (
    <p className="shrink-0 whitespace-nowrap md:text-right">
      {from && <span className="block text-xs uppercase tracking-[0.2em] text-mist">Starting at</span>}
      <span className="display text-4xl">{amount}</span>{per && <span className="ml-1 text-base text-mist">{per}</span>}
    </p>
  );
}
