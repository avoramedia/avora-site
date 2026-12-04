import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { allClients, allProjects, getViewer } from "@/lib/data";
import { Clients } from "./Clients";
import { demoMode, driveEnabled } from "@/lib/config";
import { bookingMenu } from "@/content/site";
import { Board } from "./Board";
import { inRevision } from "@/lib/revision";
import { planUsage } from "@/lib/plan";
import { fmtDate } from "@/components/portal/Status";
import { AddProject } from "./AddProject";
import { SetPassword } from "./SetPassword";
import { calendarCheck } from "@/lib/calendar";
import { unlinkedFolders, type Unlinked } from "@/lib/drive";
import { OldProjects } from "./OldProjects";

export const metadata = { title: "Admin | Avora Media" };

export default async function Admin() {
  await connection();
  const v = await getViewer();
  if (!v) redirect("/portal/login");
  if (!v.isAdmin) notFound();
  const [all, cal, clients] = await Promise.all([allProjects(), demoMode ? null : calendarCheck(), allClients()]);
  const linked = new Set(all.map((p) => p.drive_folder_id).filter(Boolean) as string[]);
  const old: Unlinked[] | null = demoMode
    ? [{ id: "f1", name: "1161 Green Holly", group: "Jody Buck" }, { id: "f2", name: "127 Cresston", group: "Jody Buck" }, { id: "f3", name: "88 Main St", group: null }]
    : driveEnabled ? await unlinkedFolders(linked).catch(() => null) : null;
  const now = Date.now();
  const monthly = clients.filter((c) => c.monthly_reels).map((c) => ({ c, u: planUsage(c, c.projects) }));
  const next = all.filter((p) => p.status === "scheduled" && p.shoot_at && Date.parse(p.shoot_at) > now).sort((a, b) => Date.parse(a.shoot_at!) - Date.parse(b.shoot_at!))[0];
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "America/New_York" }).format(now));
  const hello = hour < 12 ? "Good morning." : hour < 17 ? "Good afternoon." : "Good evening.";
  const today = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "America/New_York" }).format(now);
  const openNotes = all.filter(inRevision).length;
  return (
    <main className="relative mx-auto max-w-7xl px-5 pb-24 pt-28 md:px-8 md:pt-36">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[32rem] bg-[radial-gradient(60%_50%_at_20%_10%,rgba(125,211,252,0.08),transparent),radial-gradient(50%_40%_at_85%_0%,rgba(240,171,252,0.07),transparent)]" />
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">Studio · {today}</p>
          <h1 className="display mt-3 text-5xl md:text-7xl"><em>{hello}</em></h1>
          <p className="mt-3 text-mist">Bookings and deliveries, all in one place.{openNotes ? ` ${openNotes} ${openNotes === 1 ? "project needs" : "projects need"} a revision.` : ""}</p>
        </div>
        <a href="/portal" className="rounded-full border border-line px-5 py-2.5 text-sm text-mist hover:text-ivory">Client view ↗</a>
      </div>
      {demoMode && <p className="mt-6 rounded-2xl border border-silver/40 px-4 py-3 text-sm text-silver">Preview mode: sample data, changes aren&apos;t saved.</p>}
      {!demoMode && !driveEnabled && <p className="mt-6 rounded-2xl border border-red-300/40 px-4 py-3 text-sm text-red-200">Google Drive isn&apos;t connected yet, so galleries can&apos;t load files.</p>}
      {cal && <p className="mt-6 rounded-2xl border border-red-300/40 px-4 py-3 text-sm text-red-200">{cal.message}</p>}

      {next && (
        <a href={`/portal/projects/${next.id}`} className="group relative mt-10 block overflow-hidden rounded-3xl border border-sky-300/25 bg-gradient-to-br from-sky-300/10 via-coal to-coal p-6 md:p-8">
          <p className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-sky-200"><span className="size-2 animate-pulse rounded-full bg-sky-300" />Next shoot · {relDays(Date.parse(next.shoot_at!) - now)}</p>
          <p className="mt-3 text-2xl font-semibold tracking-tight md:text-4xl">{next.address}</p>
          <p className="mt-2 text-mist">{fmtDate(next.shoot_at)} · {next.clients?.name} · {next.package}</p>
          <span className="absolute right-6 top-6 text-2xl text-mist transition-transform group-hover:translate-x-1 md:right-8 md:top-8">→</span>
        </a>
      )}

      {monthly.length > 0 && (
        <section className="mt-10">
          <h2 className="flex items-center gap-3 text-sm text-mist"><span className="size-2 rounded-full bg-sky-300" /><span className="text-ivory">Monthly clients</span> · {monthly.length}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {monthly.map(({ c, u }) => (
              <a key={c.id} href={`/portal?as=${c.id}`} className="group rounded-3xl border border-line bg-coal/70 p-5 transition-colors hover:border-zinc-500">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate font-semibold">{c.name}</p>
                  <p className="shrink-0 text-xs text-mist">{c.monthly_reels} reels/mo</p>
                </div>
                <div className="mt-4 flex gap-1.5" aria-label={`${u.used} of ${u.total} reels this ${u.month}`}>
                  {Array.from({ length: u.total }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < u.used ? "bg-sky-300" : "bg-ivory/10"}`} />)}
                </div>
                <p className="mt-3 text-xs text-mist">{u.used} of {u.total} reels this {u.month}{u.left ? ` · ${u.left} to go` : " · all done ✓"}</p>
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="mt-10"><Board projects={all} /></div>

      <section className="mt-20">
        <h2 className="eyebrow">Toolbox</h2>
        <div className="mt-5 space-y-4">
          <AddProject clients={clients.map((c) => ({ id: c.id, name: c.name, email: c.email }))} packages={[
            ...bookingMenu.filter((c) => !c.inquiry).map((c) => ({ group: c.title, options: c.options.map((o) => ({ value: o.name, hint: o.price })) })),
            { group: "Monthly plan", options: [{ value: "Monthly reel", hint: "Counts toward their reels this month" }, { value: "Monthly content day", hint: "A shoot day for plan reels" }] },
            { group: "Other", options: [{ value: "Custom" }] },
          ]} />
          {old && <OldProjects folders={old} />}
          <Clients clients={clients} />
          <SetPassword />
        </div>
        <p className="mt-8 max-w-2xl text-sm text-mist">New bookings get their own Drive folder automatically (Avora Deliveries / client / address / Video). To deliver: drop the finals in, set status to Delivered and save. The client gets an email with a link to their gallery.</p>
      </section>
    </main>
  );
}

function relDays(ms: number) {
  const h = ms / 3600_000;
  if (h < 24) return h < 1 ? "within the hour" : `in ${Math.round(h)} ${Math.round(h) === 1 ? "hour" : "hours"}`;
  const d = Math.round(h / 24);
  return d === 1 ? "tomorrow" : `in ${d} days`;
}
