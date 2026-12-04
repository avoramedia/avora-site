import Image from "next/image";
import Link from "next/link";
import { brandWork, clientLogos, faqs, heroReel, largeHomeFee, listings, monthlyPlans, packages, planTerms, services, steps } from "@/content/site";
import { Reveal } from "@/components/Reveal";
import { HoverVideo } from "@/components/HoverVideo";
import { ChromeBackdrop, HeroTitle, MagnetLink } from "@/components/Effects";

export default function Home() {
  return (
    <main>
      {/* HERO */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden">
        <video src={heroReel} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-ink/40" />
        <div className="relative mx-auto w-full max-w-7xl px-5 pb-16 md:px-8 md:pb-24">
          <p className="eyebrow">House tours · Social reels · Monthly content</p>
          <h1 className="display mt-5 max-w-5xl text-[16vw] md:text-[9.5rem]">
            <HeroTitle />
          </h1>
          <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <p className="max-w-md text-lg text-ivory/80">Cinematic house tours and scroll-stopping reels for agents and businesses. Book online and get every file in your own Avora portal.</p>
            <div className="flex gap-3">
              <MagnetLink><Link href="/book" className="inline-block rounded-full bg-ivory px-7 py-4 text-sm font-medium text-ink">Book a shoot</Link></MagnetLink>
              <Link href="#work" className="rounded-full border border-ivory/30 px-7 py-4 text-sm backdrop-blur-sm transition-colors hover:border-ivory">See the work</Link>
            </div>
          </div>
        </div>
      </section>

      {/* LOGOS */}
      <section aria-label="Clients" className="border-y border-line py-8">
        <p className="eyebrow mb-6 text-center !text-mist">Trusted by agents and brands across Maryland</p>
        <div className="overflow-hidden">
          <div className="marquee flex w-max items-center gap-20 px-10">
            {[...clientLogos, ...clientLogos].map((l, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={l.src} alt={i < clientLogos.length ? l.name : ""} className="h-10 w-auto opacity-60 grayscale invert transition-opacity hover:opacity-100" />
            ))}
          </div>
        </div>
      </section>

      {/* WORK */}
      <section id="work" className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-36">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Selected listings</p>
            <h2 className="display mt-4 text-5xl md:text-7xl">Recent <em>work.</em></h2>
          </div>
          <p className="max-w-sm text-mist">Every listing gets a horizontal film for MLS and YouTube, plus vertical cuts built for Reels and TikTok.</p>
        </Reveal>
        <div className="mt-14 grid gap-5 md:grid-cols-2">
          {listings.map((l, i) => (
            <Reveal key={l.slug} delay={(i % 2) * 120}>
              <article className="group">
                <div className="relative aspect-video overflow-hidden rounded-2xl bg-coal">
                  <HoverVideo src={l.video} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                </div>
                <div className="mt-4 flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between md:gap-4">
                  <div>
                    <h3 className="text-xl">{l.address}</h3>
                    {l.agent && <p className="text-sm text-mist">Listed by {l.agent}</p>}
                  </div>
                  <p className="order-first text-xs uppercase tracking-widest text-mist md:order-none">{l.tags.join(" · ")}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {brandWork.map((b) => (
            <Reveal key={b.title}>
              <article className="group flex items-center gap-5 rounded-2xl border border-line p-3">
                <div className="aspect-video w-40 shrink-0 overflow-hidden rounded-xl bg-coal md:w-56">
                  <HoverVideo src={b.video} className="h-full w-full object-cover" />
                </div>
                <div>
                  <p className="eyebrow !text-mist">{b.kind}</p>
                  <h3 className="mt-1 text-lg">{b.title}</h3>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* SERVICES */}
      <section id="services" className="border-t border-line bg-coal">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-36">
          <Reveal>
            <p className="eyebrow">Services</p>
            <h2 className="display mt-4 max-w-4xl text-5xl md:text-7xl">Built to <em>scale</em> your story.</h2>
          </Reveal>
          <div className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
            {services.map((s, i) => (
              <Reveal key={s.title} delay={(i % 3) * 100} className="bg-coal">
                <div className="flex h-full flex-col p-8">
                  <span className="text-xs text-mist">0{i + 1}</span>
                  <h3 className="mt-8 text-2xl">{s.title}</h3>
                  <p className="mt-3 flex-1 text-mist">{s.body}</p>
                  <p className="mt-8 text-sm font-semibold text-silver">From {s.from}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PACKAGES */}
      <section id="packages" className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-36">
        <Reveal className="text-center">
          <p className="eyebrow">House tours</p>
          <h2 className="display mt-4 text-5xl md:text-7xl">Clear <em>pricing.</em></h2>
          <p className="mx-auto mt-5 max-w-lg text-mist">Homes over {largeHomeFee.threshold} add {largeHomeFee.price.replace("+", "")}. <Link href="/pricing" className="text-ivory underline underline-offset-4">See reels, bundles and plans</Link>.</p>
        </Reveal>
        <div className="mt-16 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {packages.map((p, i) => (
            <Reveal key={p.name} delay={i * 100}>
              <div className={`flex h-full flex-col rounded-2xl p-8 ${p.featured ? "bg-ivory text-ink" : "border border-line"}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold leading-tight">{p.name}</h3>
                  {p.featured && <span className="shrink-0 rounded-full bg-ink px-3 py-1 text-xs text-ivory">Complete</span>}
                </div>
                <p className={`mt-2 ${p.featured ? "text-ink/60" : "text-mist"}`}>{p.tagline}</p>
                <p className="display mt-8 text-6xl">{p.price}</p>
                <ul className="mt-8 flex-1 space-y-3">
                  {p.items.map((it) => (
                    <li key={it} className="flex gap-3"><span aria-hidden className={p.featured ? "text-ink" : "text-silver"}>—</span>{it}</li>
                  ))}
                </ul>
                <Link href={`/book?package=${p.name.toLowerCase()}`} className={`mt-10 rounded-full py-4 text-center text-sm font-medium transition-transform hover:-translate-y-0.5 ${p.featured ? "bg-ink text-ivory" : "bg-ivory text-ink"}`}>Book this tour</Link>
              </div>
            </Reveal>
          ))}
        </div>
      </section>


      {/* MONTHLY PLANS */}
      <section id="plans" className="border-t border-line bg-coal">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-36">
          <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="eyebrow">Monthly plans</p>
              <h2 className="display mt-4 text-5xl md:text-7xl">Stay in the <em>feed.</em></h2>
            </div>
            <p className="max-w-sm text-mist">{planTerms} New businesses can start with a $250 try-it video, credited to your first month.</p>
          </Reveal>
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {monthlyPlans.map((p, i) => (
              <Reveal key={p.name} delay={i * 100}>
                <div className={`flex h-full flex-col rounded-2xl p-8 ${p.featured ? "border border-silver/60 bg-ink" : "border border-line"}`}>
                  <h3 className="text-xl font-semibold">{p.name}</h3>
                  <p className="mt-6"><span className="display text-6xl">{p.price}</span><span className="text-mist">{p.per}</span></p>
                  <ul className="mt-6 flex-1 space-y-2 text-ivory/90">{p.items.map((it) => <li key={it}>— {it}</li>)}</ul>
                  <Link href="/book?type=plans" className="mt-8 rounded-full border border-ivory/30 py-3.5 text-center text-sm transition-colors hover:border-ivory">Start {p.name}</Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PROCESS + PORTAL */}
      <section id="process" className="border-t border-line">
        <div className="mx-auto grid max-w-7xl gap-16 px-5 py-24 md:grid-cols-2 md:px-8 md:py-36">
          <Reveal>
            <p className="eyebrow">How it works</p>
            <h2 className="display mt-4 text-5xl md:text-7xl">Booked to <em>posted.</em></h2>
            <p className="mt-6 max-w-md text-mist">Your Avora portal keeps every shoot, film and reel in one place. Book again in a few taps, track edits, and download everything ready to post.</p>
            <Link href="/portal" className="mt-8 inline-block rounded-full border border-ivory/30 px-7 py-4 text-sm transition-colors hover:border-ivory">Open client portal</Link>
          </Reveal>
          <ol className="space-y-px overflow-hidden rounded-2xl border border-line bg-line">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 80} className="bg-coal">
                <li className="flex gap-6 p-7">
                  <span className="display text-3xl"><em>{s.n}</em></span>
                  <div><h3 className="text-xl">{s.title}</h3><p className="mt-2 text-mist">{s.body}</p></div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ABOUT */}
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-36">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <Reveal>
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-coal">
              <Image src="/drew-headshot.JPG" alt="Drew Chavis, creative director of Avora Media" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
            </div>
          </Reveal>
          <Reveal delay={120}>
            <p className="eyebrow">Creative director</p>
            <h2 className="display mt-4 text-5xl md:text-6xl">Drew <em>Chavis.</em></h2>
            <p className="mt-6 max-w-lg text-lg text-ivory/80">Based in Maryland, I craft modern, high-impact visuals that feel fresh, premium and unmistakably on-brand. Planned shots, smooth camera movement, true color and an edit built for how people actually watch, so your listing or business looks like the best one in the feed.</p>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-line">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 md:grid-cols-3 md:px-8 md:py-36">
          <Reveal>
            <p className="eyebrow">FAQ</p>
            <h2 className="display mt-4 text-5xl">Questions, <em>answered.</em></h2>
          </Reveal>
          <div className="divide-y divide-line border-y border-line md:col-span-2">
            {faqs.map((f) => (
              <details key={f.q} className="group py-6">
                <summary className="flex cursor-pointer list-none items-center justify-between text-lg">
                  {f.q}<span className="text-2xl text-silver transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-mist">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden border-t border-line">
        <ChromeBackdrop />
        <div className="relative mx-auto max-w-7xl px-5 py-28 text-center md:px-8 md:py-40">
          <Reveal>
            <h2 className="display mx-auto max-w-4xl text-6xl md:text-8xl">Ready to <em>stand out?</em></h2>
            <div className="mt-10 flex justify-center gap-3">
              <MagnetLink><Link href="/book" className="inline-block rounded-full bg-ivory px-8 py-4 text-sm font-medium text-ink">Book a shoot</Link></MagnetLink>
              <a href="mailto:drew@avoramedia.co" className="rounded-full border border-ivory/30 px-8 py-4 text-sm hover:border-ivory">Email Drew</a>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
