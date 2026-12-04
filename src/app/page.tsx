import Image from "next/image";
import Link from "next/link";
import { bookingMenu, clientLogos, faqs, heroLight, heroPoster, heroReel, optionDetails, steps, work } from "@/content/site";
import { Reveal } from "@/components/Reveal";
import { ChromeBackdrop, MagnetLink } from "@/components/Effects";
import { Hero } from "@/components/motion/Hero";
import { WorkRail } from "@/components/motion/WorkRail";
import { ServicesTabs } from "@/components/motion/ServicesTabs";

export default function Home() {
  return (
    <main>
      <Hero reel={heroReel} light={heroLight} poster={heroPoster} />

      {/* LOGOS */}
      <section aria-label="Clients" className="border-y border-line py-8">
        <p className="eyebrow mb-6 text-center !text-mist">Trusted by agents and brands across Maryland</p>
        <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_15%,black_85%,transparent)]">
          <div className="marquee flex w-max items-center gap-14 px-10">
            {Array.from({ length: 8 }, () => clientLogos).flat().map((l, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={l.src} alt={i < clientLogos.length ? l.name : ""} aria-hidden={i >= clientLogos.length || undefined} className="h-20 w-auto opacity-70 transition-opacity duration-500 hover:opacity-100 md:h-24" />
            ))}
          </div>
        </div>
      </section>

      <WorkRail items={work} />

      {/* SERVICES = BOOKING OPTIONS */}
      <section id="services" className="border-t border-line bg-coal/40">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-36">
          <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="eyebrow">Services</p>
              <h2 className="display mt-4 max-w-4xl text-5xl md:text-7xl">Built to <em>scale</em> your story.</h2>
            </div>
            <p className="max-w-sm text-mist">Pick a service, choose an option, and book it in one tap. <Link href="/pricing" className="text-ivory underline underline-offset-4">Full pricing</Link></p>
          </Reveal>
          <Reveal delay={100}><ServicesTabs menu={bookingMenu} details={optionDetails} /></Reveal>
        </div>
      </section>

      {/* PROCESS + PORTAL */}
      <section id="process" className="border-t border-line">
        <div className="mx-auto grid max-w-7xl gap-16 px-5 py-24 md:grid-cols-2 md:px-8 md:py-36">
          <Reveal>
            <div className="md:sticky md:top-32">
              <p className="eyebrow">How it works</p>
              <h2 className="display mt-4 text-5xl md:text-7xl">Booked to <em>posted.</em></h2>
              <p className="mt-6 max-w-md text-mist">Your Avora portal keeps every shoot, film and reel in one place. Book again in a few taps, track edits, and download everything ready to post.</p>
              <Link href="/portal" className="press mt-8 inline-block rounded-full border border-ivory/30 px-7 py-4 text-sm hover:border-ivory">Open client portal</Link>
            </div>
          </Reveal>
          <ol className="space-y-4">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 80}>
                <li className="group flex gap-6 rounded-2xl border border-line bg-coal p-7 transition-colors duration-500 hover:border-ivory/40">
                  <span className="display text-4xl transition-transform duration-500 group-hover:-translate-y-1"><em>{s.n}</em></span>
                  <div><h3 className="text-xl font-semibold">{s.title}</h3><p className="mt-2 text-mist">{s.body}</p></div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ABOUT */}
      <section className="border-t border-line">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-24 md:grid-cols-2 md:px-8 md:py-36">
          <Reveal>
            <div className="group relative aspect-square overflow-hidden rounded-3xl bg-coal">
              <Image src="/drew-headshot.JPG" alt="Drew Chavis, creative director of Avora Media" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-105" />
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
              <details key={f.q} className="faq group py-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg transition-colors hover:text-silver">
                  {f.q}<span className="text-2xl text-silver transition-transform duration-500 group-open:rotate-45">+</span>
                </summary>
                <div className="faq-body"><p className="pt-3 max-w-2xl text-mist">{f.a}</p></div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden border-t border-line">
        <ChromeBackdrop />
        <div className="relative mx-auto max-w-7xl px-5 py-28 text-center md:px-8 md:py-44">
          <Reveal>
            <h2 className="display mx-auto max-w-4xl text-6xl md:text-8xl">Ready to <em>stand out?</em></h2>
            <div className="mt-10 flex justify-center gap-3">
              <MagnetLink><Link href="/book" className="press shine inline-block rounded-full bg-ivory px-8 py-4 text-sm font-medium text-ink">Book a shoot</Link></MagnetLink>
              <a href="mailto:drew@avoramedia.co" className="press rounded-full border border-ivory/30 px-8 py-4 text-sm hover:border-ivory">Email Drew</a>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
