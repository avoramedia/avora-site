import Link from "next/link";
import { bookingMenu, largeHomeFee, monthlyFrom, packages } from "@/content/site";

const brand = bookingMenu.find((c) => c.key === "brand")!;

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
            {brand.options.map((v) => (
              <li key={v.name} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
                <span><span className="block font-semibold">{v.name}</span>{v.name.startsWith("Try-it") && <span className="text-sm text-mist">Credited to your first month on a plan</span>}</span>
                <span className="flex items-center gap-4">
                  <span className="display whitespace-nowrap text-3xl">{v.price}</span>
                  <Link href={`/book?package=${encodeURIComponent(v.name.toLowerCase())}`} className="press whitespace-nowrap rounded-full bg-ivory px-5 py-2.5 text-sm font-medium text-ink">Book</Link>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="display text-3xl md:text-4xl">Monthly content</h2>
          <div className="mt-6 border-y border-line py-6">
            <p className="text-sm text-mist">Starting at</p>
            <p className="display mt-1 text-5xl">{monthlyFrom.price}<span className="text-xl text-mist">{monthlyFrom.per}</span></p>
            <ul className="mt-4 space-y-1 text-sm text-mist">{monthlyFrom.points.map((x) => <li key={x}>— {x}</li>)}</ul>
          </div>
          <Link href="/book?type=plans" className="press mt-6 inline-block rounded-full bg-ivory px-7 py-3.5 text-sm font-medium text-ink">Let&apos;s talk</Link>
        </div>
      </section>
    </main>
  );
}
