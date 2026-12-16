"use client";
import { useActionState, useEffect, useState, useTransition } from "react";
import { checkCode, createBooking, type CodeCheck } from "./actions";
import { applyCode, fmt, type CodeTerms, type Rates } from "@/lib/pricing";
import { DatePicker } from "./DatePicker";
import { AddToCalendar } from "./AddToCalendar";
import { AddressInput } from "./AddressInput";
import { Select } from "@/components/ui/Select";
import type { Day } from "@/lib/slots";
import type { BookCategory } from "@/content/site";

const field = "w-full rounded-xl border border-line bg-coal px-4 py-3.5 text-base outline-none transition-colors focus:border-silver";

export type Me = { name: string; email: string; phone: string; brokerage: string };

export function BookingForm({ menu, initialType, initialOption, me = null, rates = {} }: { menu: BookCategory[]; initialType: string; initialOption: string; sizes?: string[]; me?: Me | null; rates?: Rates }) {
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
  const shoot = !!cat?.needsShoot && !cat.options.find((o) => o.name === option)?.inquiry; // try-it video etc. are requests, no time picked
  const large = false; // home size question removed (Drew, 2026-12-07)

  // Open times depend on where the shoot is and how long it runs, so they're fetched once the address is in.
  useEffect(() => {
    if (!shoot || !option || address.trim().length < 6) { setDays(null); return; }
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
  }, [shoot, option, address, large, coords, retry]);
  const chosen = cat?.options.find((o) => o.name === option);
  // Price shown: the client's own rate when they have one, then any discount code.
  const priceText = (o: { name: string; price: string }) => (rates[o.name] != null ? fmt(rates[o.name]) : o.price);
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState<CodeTerms | null>(null);
  const [codeMsg, setCodeMsg] = useState<CodeCheck | null>(null);
  const [checking, startCheck] = useTransition();
  const listPrice = chosen ? (rates[chosen.name] ?? (/^\$[\d,]+$/.test(chosen.price) ? Number(chosen.price.replace(/[$,]/g, "")) : null)) : null;
  const finalPrice = listPrice != null ? applyCode(listPrice, code) : null;
  const apply = () => startCheck(async () => {
    const r = await checkCode(codeInput);
    setCodeMsg(r); setCode(r.ok ? r.terms : null);
  });

  const pickType = (c: BookCategory) => { setType(c.key); setOption(c.options[0].name); setSlot(""); };
  const ready = !!cat && !!chosen && (!shoot || !!slot);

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
                options={cat.options.map((o) => ({ value: o.name, label: o.name, hint: priceText(o) }))} />
              {chosen && <Price text={finalPrice != null ? fmt(finalPrice) : chosen.price} was={finalPrice != null && finalPrice !== dollarsOf(chosen.price) ? chosen.price : undefined} />}
            </div>
            {cat.note && <p className="mt-3 text-sm text-mist">{cat.note}</p>}
            {chosen && rates[chosen.name] != null && <p className="mt-3 text-sm text-emerald-300">✓ Your rate as a returning client.</p>}
          </div>
        )}
      </fieldset>

      {shoot && (
        <fieldset className="grid min-w-0 gap-4 md:grid-cols-3">
          <legend className="mb-4 text-lg">2. {cat.askSize ? "Where's the property?" : "Where are we shooting?"}</legend>
          <div className="md:col-span-3">
            <AddressInput label={cat.askSize ? "Property address" : "Business address"} value={address} onChange={setAddress} onPick={(s) => setCoords(s?.lat != null && s.lon != null ? { lat: s.lat, lon: s.lon } : null)} />
            {coords && <><input type="hidden" name="lat" value={coords.lat} /><input type="hidden" name="lon" value={coords.lon} /></>}
          </div>
        </fieldset>
      )}

      {shoot && (
        <fieldset className="min-w-0">
          <legend className="text-lg">3. Date and time <span className="text-sm text-mist">(Eastern)</span></legend>
          {address.trim().length < 6 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-line p-6 text-mist">Enter the address above and we&apos;ll show the times that work with the schedule, travel included.</p>
          ) : days === null || (loading && !days.length) ? (
            <p className="mt-4 rounded-2xl border border-line p-6 text-mist" role="status">Finding times that fit…</p>
          ) : failed ? (
            <p className="mt-4 rounded-2xl border border-line p-6 text-mist" role="alert">Our booking calendar is having a quick hiccup. Give it a minute, then <button type="button" onClick={() => setRetry((n) => n + 1)} className="text-ivory underline underline-offset-4">try again</button>. Or email drew@avoramedia.co and we&apos;ll book you in.</p>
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
          <legend className="mb-4 text-lg">{shoot ? 4 : 2}. Your details</legend>
          {me && <p className="-mt-2 text-sm text-emerald-300 md:col-span-2">✓ Filled in from your client account. Change anything that&apos;s different this time.</p>}
          <div><label htmlFor="name" className="mb-2 block text-sm text-mist">Your name</label><input id="name" name="name" required autoComplete="name" defaultValue={me?.name} className={field} /></div>
          <div><label htmlFor="email" className="mb-2 block text-sm text-mist">Email</label><input id="email" name="email" type="email" required autoComplete="email" defaultValue={me?.email} className={field} /></div>
          <div><label htmlFor="phone" className="mb-2 block text-sm text-mist">Phone</label><input id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={me?.phone} className={field} /></div>
          <div className={cat.askSize ? "" : "md:col-span-2"}><label htmlFor="brokerage" className="mb-2 block text-sm text-mist">{cat.askSize ? "Brokerage (optional)" : "Business or brokerage (optional)"}</label><input id="brokerage" name="brokerage" autoComplete="organization" defaultValue={me?.brokerage} className={field} /></div>
          {shoot && (
            <div className="md:col-span-2">
              <label htmlFor="code" className="mb-2 block text-sm text-mist">Discount code (optional)</label>
              <div className="flex gap-2">
                <input id="code" value={codeInput} onChange={(e) => { setCodeInput(e.target.value.toUpperCase()); if (code || codeMsg) { setCode(null); setCodeMsg(null); } }}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (codeInput.trim()) apply(); } }}
                  autoComplete="off" spellCheck={false} className={`${field} uppercase md:max-w-xs`} />
                {codeInput.trim() && !code && <button type="button" onClick={apply} disabled={checking} className="press rounded-full border border-line px-5 text-sm hover:border-silver disabled:opacity-60">{checking ? "…" : "Apply"}</button>}
              </div>
              <input type="hidden" name="code" value={code?.code ?? ""} />
              {codeMsg && <p role="status" className={`mt-2 text-sm ${codeMsg.ok ? "text-emerald-300" : "text-red-300"}`}>{codeMsg.ok ? `✓ ${codeMsg.terms.code} applied: ${codeMsg.label}.` : codeMsg.message}</p>}
            </div>
          )}
          <div className="md:col-span-2"><label htmlFor="notes" className="mb-2 block text-sm text-mist">{cat.askSize ? "Access notes (lockbox, gate code, pets)" : "Anything we should know?"}</label><textarea id="notes" name="notes" rows={3} className={field} /></div>
        </fieldset>
      )}

      <div className="flex flex-col gap-4 border-t border-line pt-8 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-mist">{chosen ? `${chosen.name} · ${finalPrice != null ? fmt(finalPrice) : chosen.price}${code ? ` with ${code.code}` : ""}` : "Choose what you'd like to book."}</p>
        <button disabled={pending || !ready} className="press shine rounded-full bg-ivory px-10 py-4 text-sm font-medium text-ink disabled:pointer-events-none disabled:opacity-40">
          {pending ? "Booking…" : !cat ? "Choose a type to continue" : !ready ? (address.trim().length < 6 ? "Add the address to continue" : "Pick a time to continue") : shoot ? "Confirm booking" : "Send request"}
        </button>
      </div>
      {state && !state.ok && <p role="alert" className="text-red-300">{state.message}</p>}
    </form>
  );
}

/** "Starting at $1,000/mo" → small "Starting at" over a big "$1,000" with a small "/mo", so it fits the box. */
const dollarsOf = (s: string) => (/^\$[\d,]+$/.test(s) ? Number(s.replace(/[$,]/g, "")) : null);

function Price({ text, was }: { text: string; was?: string }) {
  const from = text.startsWith("Starting at");
  const rest = from ? text.replace("Starting at", "").trim() : text;
  const [, amount, per] = rest.match(/^(.*?)(\/\w+)?$/) ?? [, rest, ""];
  return (
    <p className="shrink-0 whitespace-nowrap md:text-right">
      {from && <span className="block text-xs uppercase tracking-[0.2em] text-mist">Starting at</span>}
      {was && <span className="mr-2 text-lg text-mist line-through">{was}</span>}
      <span className="display text-4xl">{amount}</span>{per && <span className="ml-1 text-base text-mist">{per}</span>}
    </p>
  );
}
