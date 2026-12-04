import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { clientPortalForAdmin, getViewer, myProjects } from "@/lib/data";
import { demoMode } from "@/lib/config";
import { StatusTrack, fmtDate } from "@/components/portal/Status";
import { Library } from "@/components/portal/Library";
import { inRevision } from "@/lib/revision";
import { planUsage } from "@/lib/plan";
import { signOut } from "./actions";

export const metadata = { title: "Your projects | Avora Media" };

export default async function Portal({ searchParams }: { searchParams: Promise<{ as?: string }> }) {
  await connection();
  const signedIn = await getViewer();
  if (!signedIn) redirect("/portal/login");
  // Admin preview: ?as=<client id> shows that client's portal, read-only.
  const as = (await searchParams).as;
  const preview = signedIn.isAdmin && as ? await clientPortalForAdmin(as) : null;
  const viewer = preview ? { ...signedIn, name: preview.client.name, isAdmin: false } : signedIn;
  const projects = preview ? preview.projects : await myProjects();
  const now = Date.now();
  const months = projects.filter((p) => p.kind === "monthly").sort((a, b) => (b.plan_month ?? "").localeCompare(a.plan_month ?? ""));
  const oneOffs = projects.filter((p) => p.kind !== "monthly");
  const active = oneOffs.filter((p) => (p.status !== "delivered" && p.status !== "cancelled") || inRevision(p));
  const ready = oneOffs.filter((p) => p.status === "delivered" && !inRevision(p));
  // The one thing to look at first: the next shoot, else whatever is being edited.
  const next = active.filter((p) => p.shoot_at && Date.parse(p.shoot_at) > now).sort((a, b) => Date.parse(a.shoot_at!) - Date.parse(b.shoot_at!))[0] ?? active[0];
  const client = preview ? preview.client : signedIn.client;
  const plan = client?.monthly_reels ? planUsage(client, projects) : null;
  const first = viewer.name.includes("@") ? null : viewer.name.split(" ")[0];

  return (
    <main className="relative mx-auto max-w-6xl px-5 pb-24 pt-28 md:px-8 md:pt-36">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[30rem] bg-[radial-gradient(55%_50%_at_15%_5%,rgba(110,231,183,0.07),transparent),radial-gradient(45%_40%_at_90%_0%,rgba(125,211,252,0.07),transparent)]" />
      {preview && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-300/30 bg-sky-300/10 px-4 py-3 text-sm text-sky-100">
          <span>👀 You&apos;re seeing exactly what <b>{preview.client.name}</b> sees. Nothing here can be changed in this view.</span>
          <Link href="/admin" className="rounded-full bg-ivory px-4 py-1.5 font-medium text-ink">Back to Admin</Link>
        </div>
      )}
      {demoMode && !preview && <p className="mb-8 rounded-2xl border border-silver/40 px-4 py-3 text-sm text-silver">Preview mode with sample projects. Real client data appears once the portal is connected.</p>}
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">Client portal</p>
          <h1 className="display mt-3 text-5xl md:text-7xl">{first ? <>Hi, <em>{first}.</em></> : <>Welcome <em>back.</em></>}</h1>
          <p className="mt-3 text-mist">
            {ready.length} {ready.length === 1 ? "project" : "projects"} ready to download{active.length ? ` · ${active.length} in progress` : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3 whitespace-nowrap">
          {!preview && viewer.isAdmin && <Link href="/admin" className="rounded-full border border-line px-5 py-3 text-sm hover:border-ivory">Admin</Link>}
          <Link href="/book" className="press shine rounded-full bg-ivory px-6 py-3 text-sm font-medium text-ink">Book a new shoot</Link>
          {!preview && <form action={signOut}><button className="rounded-full px-4 py-3 text-sm text-mist hover:text-ivory">Sign out</button></form>}
        </div>
      </div>

      {plan && (
        <section aria-label="Your monthly plan" className="relative mt-12 overflow-hidden rounded-3xl border border-sky-300/25 bg-gradient-to-br from-sky-300/10 via-coal to-coal p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-8">
            <Ring used={plan.used} total={plan.total} />
            <div className="min-w-0 flex-1">
              <p className="text-xs uppercase tracking-[0.25em] text-sky-200">Your monthly plan · {plan.month}</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">
                {plan.left ? <>{plan.left} {plan.left === 1 ? "reel" : "reels"} left this month</> : <>All {plan.total} reels this month are in ✓</>}
              </h2>
              <p className="mt-1 text-sm text-mist">
                {plan.total} reels a month{plan.since ? ` · member since ${plan.since.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}` : ""}
                {plan.minEnd && plan.minEnd.getTime() > now ? ` · 3-month minimum through ${plan.minEnd.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}` : ""}
              </p>
            </div>
            {!preview && plan.left > 0 && <Link href="/book?type=plans" className="press shine shrink-0 rounded-full bg-ivory px-6 py-3 text-sm font-medium text-ink">Plan this month&apos;s reels</Link>}
          </div>
        </section>
      )}

      {next && (
        <Link href={`/portal/projects/${next.id}${preview ? "?view=client" : ""}`} className="group mt-12 block rounded-3xl border border-line bg-gradient-to-br from-coal via-coal to-ink p-6 transition-colors hover:border-zinc-500 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-mist">Up next</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight md:text-4xl">{next.address}</h2>
              <p className="mt-1 text-mist">{next.package} · {fmtDate(next.shoot_at)}</p>
            </div>
            <span className="text-2xl text-mist transition-transform group-hover:translate-x-1">→</span>
          </div>
          <div className="mt-8"><StatusTrack status={next.status} /></div>
        </Link>
      )}

      {months.length > 0 && (
        <section className="mt-16">
          <h2 className="display text-3xl md:text-4xl">Monthly <em>content</em></h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {months.map((m) => {
              const total = m.reels_total ?? 0, done = Math.min(total, m.reels_done ?? 0);
              return (
                <Link key={m.id} href={`/portal/projects/${m.id}${preview ? "?view=client" : ""}`} className="group rounded-3xl border border-line bg-coal p-5 transition-colors hover:border-zinc-500">
                  <p className="text-xs uppercase tracking-[0.2em] text-sky-200">🔁 Monthly</p>
                  <h3 className="mt-2 text-lg font-semibold tracking-tight">{m.address.replace(" · Monthly content", "")}</h3>
                  <div className="mt-4 flex gap-1.5" aria-label={`${done} of ${total} reels ready`}>
                    {Array.from({ length: total }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < done ? "bg-sky-300" : "bg-ivory/10"}`} />)}
                  </div>
                  <p className="mt-3 text-sm text-mist">{done >= total ? `All ${total} reels ready ✓` : `${done} of ${total} reels ready`}</p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <Library projects={oneOffs} suffix={preview ? "?view=client" : ""} title={months.length ? <>One-off <em>projects</em></> : undefined} />
    </main>
  );
}

/** Progress ring for the month's reels. */
function Ring({ used, total }: { used: number; total: number }) {
  const r = 34, c = 2 * Math.PI * r, f = total ? Math.min(1, used / total) : 0;
  return (
    <div className="relative size-24 shrink-0">
      <svg viewBox="0 0 80 80" className="size-24 -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="currentColor" strokeWidth="6" className="text-ivory/10" />
        <circle cx="40" cy="40" r={r} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="text-sky-300 transition-[stroke-dashoffset] duration-1000"
          strokeDasharray={c} strokeDashoffset={c * (1 - f)} />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-center leading-none"><span><b className="text-2xl">{used}</b><span className="text-sm text-mist">/{total}</span></span></span>
    </div>
  );
}
