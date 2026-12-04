import Link from "next/link";
import { largeHomeFee, monthlyPlans, packages, planTerms, singleVideos } from "@/content/site";

export const metadata = { title: "Pricing | Avora Media" };

export default function Pricing() {
  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-28 md:px-8 md:pt-36">
      <p className="eyebrow">Pricing</p>
      <h1 className="display mt-4 text-5xl md:text-7xl">Priced up <em>front.</em></h1>

      <section className="mt-16">
        <h2 className="display text-3xl md:text-4xl">House tours</h2>
        <p className="mt-2 text-mist">Homes over {largeHomeFee.threshold}: {largeHomeFee.price}.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {packages.map((p) => (
            <div key={p.name} className={`flex flex-col rounded-2xl p-7 ${p.featured ? "bg-ivory text-ink" : "border border-line"}`}>
              <h3 className="text-lg font-semibold leading-tight">{p.name}</h3>
              <p className={`text-sm ${p.featured ? "text-ink/60" : "text-mist"}`}>{p.tagline}</p>
              <p className="display mt-6 text-5xl">{p.price}</p>
              <ul className="mt-6 flex-1 space-y-2 text-sm">{p.items.map((i) => <li key={i}>— {i}</li>)}</ul>
              <Link href={`/book?package=${encodeURIComponent(p.name.toLowerCase())}`} className={`mt-8 rounded-full py-3.5 text-center text-sm font-medium ${p.featured ? "bg-ink text-ivory" : "bg-ivory text-ink"}`}>Book</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-24 grid gap-14 md:grid-cols-2">
        <div>
          <h2 className="display text-3xl md:text-4xl">Brand content</h2>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {singleVideos.map((v) => (
              <li key={v.name} className="flex items-baseline justify-between gap-6 py-4">
                <span><span className="block">{v.name}</span><span className="text-sm text-mist">{v.note}</span></span>
                <span className="whitespace-nowrap font-semibold text-silver">{v.price}</span>
              </li>
            ))}
          </ul>
          <Link href="/book?package=signature%20reel" className="mt-6 inline-block text-sm underline underline-offset-4">Book a Signature Reel</Link>
        </div>
        <div>
          <h2 className="display text-3xl md:text-4xl">Monthly plans</h2>
          <p className="mt-2 text-mist">{planTerms}</p>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {monthlyPlans.map((p) => (
              <li key={p.name} className="flex items-baseline justify-between gap-6 py-4">
                <span><span className="block">{p.name}</span><span className="text-sm text-mist">{p.items.join(" + ")}</span></span>
                <span className="whitespace-nowrap font-semibold text-silver">{p.price}{p.per}</span>
              </li>
            ))}
          </ul>
          <Link href="/book?type=plans" className="mt-6 inline-block text-sm underline underline-offset-4">Start a plan</Link>
        </div>
      </section>
    </main>
  );
}
