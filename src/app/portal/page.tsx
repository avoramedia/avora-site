import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer, myProjects } from "@/lib/data";
import { demoMode } from "@/lib/config";
import { StatusPill, StatusTrack, fmtDate } from "@/components/portal/Status";
import { signOut } from "./actions";

export const metadata = { title: "Your projects | Avora Media" };

export default async function Portal() {
  await connection();
  const viewer = await getViewer();
  if (!viewer) redirect("/portal/login");
  const projects = await myProjects();
  const upcoming = projects.filter((p) => p.status !== "delivered" && p.status !== "cancelled");
  const delivered = projects.filter((p) => p.status === "delivered");
  const first = viewer.name.includes("@") ? null : viewer.name.split(" ")[0];

  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-28 md:px-8 md:pt-36">
      {demoMode && <p className="mb-8 rounded-xl border border-silver/40 px-4 py-3 text-sm text-silver">Preview mode with sample projects. Real client data appears once the portal is connected.</p>}
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">Client portal</p>
          <h1 className="display mt-3 text-5xl md:text-7xl">{first ? `Hi, ${first}.` : "Welcome back."}</h1>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3 whitespace-nowrap">
          {viewer.isAdmin && <Link href="/admin" className="rounded-full border border-line px-5 py-3 text-sm hover:border-ivory">Admin</Link>}
          <Link href="/book" className="rounded-full bg-ivory px-6 py-3 text-sm font-medium text-ink">Book a new shoot</Link>
          <form action={signOut}><button className="rounded-full px-4 py-3 text-sm text-mist hover:text-ivory">Sign out</button></form>
        </div>
      </div>

      <section className="mt-16">
        <h2 className="text-sm text-mist">In progress</h2>
        {upcoming.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-line p-8 text-mist">Nothing scheduled. <Link href="/book" className="text-ivory underline underline-offset-4">Book your next shoot</Link>.</p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {upcoming.map((p) => (
              <Link key={p.id} href={`/portal/projects/${p.id}`} className="rounded-2xl border border-line bg-coal p-6 transition-colors hover:border-mist">
                <div className="flex items-start justify-between gap-4">
                  <div><h3 className="text-xl">{p.address}</h3><p className="mt-1 text-sm text-mist">{p.package} · {fmtDate(p.shoot_at)}</p></div>
                  <StatusPill status={p.status} />
                </div>
                <div className="mt-6"><StatusTrack status={p.status} /></div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-16">
        <h2 className="text-sm text-mist">Delivered</h2>
        {delivered.length === 0 ? (
          <p className="mt-4 text-mist">Your finished films and reels will appear here.</p>
        ) : (
          <div className="mt-4 divide-y divide-line border-y border-line">
            {delivered.map((p) => (
              <Link key={p.id} href={`/portal/projects/${p.id}`} className="flex items-center justify-between gap-4 py-5 hover:text-silver">
                <div><h3 className="text-lg">{p.address}</h3><p className="text-sm text-mist">{p.package} · delivered {fmtDate(p.delivered_at, false)}</p></div>
                <span className="text-sm">View files →</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
