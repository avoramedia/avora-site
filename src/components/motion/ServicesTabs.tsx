"use client";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { monthlyFrom, type BookCategory } from "@/content/site";

// Services = what you can book. Pick a type, see its options and prices, book any of them in one tap.
export function ServicesTabs({ menu, details }: { menu: BookCategory[]; details: Record<string, string[]> }) {
  const [active, setActive] = useState(menu[0].key);
  const cat = menu.find((c) => c.key === active)!;
  return (
    <div className="mt-14 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div role="tablist" aria-label="Services" className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:flex-col lg:overflow-visible">
        {menu.map((c, i) => (
          <button key={c.key} role="tab" aria-selected={active === c.key} onClick={() => setActive(c.key)}
            className={`press group relative shrink-0 rounded-2xl border px-5 py-4 text-left lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:px-7 lg:py-6 ${active === c.key ? "border-ivory/60 bg-coal" : "border-line hover:border-mist"}`}>
            <span className="flex w-full items-baseline justify-between gap-6">
              <span className="flex items-baseline gap-4">
                <span className="hidden text-xs text-mist lg:inline">0{i + 1}</span>
                <span className="whitespace-nowrap text-lg font-semibold lg:text-2xl">{c.title}</span>
              </span>
              <span className="hidden whitespace-nowrap text-sm text-silver lg:inline">{c.inquiry ? `from ${monthlyFrom.price}${monthlyFrom.per}` : `from ${c.options[0].price}`}</span>
            </span>
            <span className={`mt-2 hidden max-w-sm text-sm lg:block ${active === c.key ? "text-mist" : "text-mist/60"}`}>{c.blurb}</span>
            {active === c.key && <motion.span layoutId="svc-pill" className="absolute inset-y-3 left-0 w-[3px] rounded-full bg-ivory" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="relative min-h-[420px] overflow-hidden rounded-3xl border border-line bg-coal p-6 md:p-10">
        <AnimatePresence mode="wait">
          <motion.div key={cat.key} initial={{ opacity: 0, y: 18, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -12, filter: "blur(6px)" }} transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }}>
            <h3 className="display text-4xl md:text-5xl">{cat.title.split(" ")[0]} <em>{cat.title.split(" ").slice(1).join(" ")}</em></h3>
            <p className="mt-3 max-w-lg text-mist">{cat.blurb}</p>
            {cat.inquiry ? (
              <div className="mt-8 border-y border-line py-8">
                <p className="text-sm text-mist">Starting at</p>
                <p className="display mt-1 text-6xl md:text-7xl">{monthlyFrom.price}<span className="text-2xl text-mist md:text-3xl">{monthlyFrom.per}</span></p>
                <ul className="mt-6 space-y-2 text-mist">{monthlyFrom.points.map((x) => <li key={x}>— {x}</li>)}</ul>
                <Link href="/book?type=plans" className="press shine mt-8 inline-block rounded-full bg-ivory px-7 py-3.5 text-sm font-medium text-ink">Let&apos;s talk</Link>
              </div>
            ) : (
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {cat.options.map((o, i) => (
                <motion.li key={o.name} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + i * 0.06, duration: 0.4 }}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold">{o.name}</p>
                    {details[o.name] && <p className="text-sm text-mist">{details[o.name].join(" · ")}</p>}
                  </div>
                  <div className="flex items-center gap-4">
                    {!o.inquiry && <span className="display whitespace-nowrap text-3xl">{o.price}</span>}
                    <Link href={`/book?package=${encodeURIComponent(o.name.toLowerCase())}`} className="press shine whitespace-nowrap rounded-full bg-ivory px-5 py-2.5 text-sm font-medium text-ink">{o.inquiry ? "Contact us" : "Book"}</Link>
                  </div>
                </motion.li>
              ))}
            </ul>
            )}
            {cat.note && !cat.inquiry && <p className="mt-4 text-sm text-mist">{cat.note}</p>}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
