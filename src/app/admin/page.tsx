import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { allClients, allProjects, getViewer, type Project } from "@/lib/data";
import { Clients } from "./Clients";
import { demoMode, driveEnabled } from "@/lib/config";
import { packages } from "@/content/site";
import { ProjectRow } from "./ProjectRow";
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
  const groups: [string, Project[]][] = [
    ["New requests", all.filter((p) => p.status === "requested")],
    ["Upcoming shoots", all.filter((p) => p.status === "scheduled")],
    ["In editing", all.filter((p) => p.status === "shot" || p.status === "editing")],
    ["Delivered", all.filter((p) => p.status === "delivered").reverse()],
  ];
  return (
    <main className="mx-auto max-w-7xl px-5 pb-24 pt-28 md:px-8 md:pt-36">
      <p className="eyebrow">Admin</p>
      <h1 className="display mt-3 text-5xl md:text-6xl">Bookings and deliveries</h1>
      {demoMode && <p className="mt-6 rounded-xl border border-silver/40 px-4 py-3 text-sm text-silver">Preview mode: sample data, changes aren&apos;t saved.</p>}
      {!demoMode && !driveEnabled && <p className="mt-6 rounded-xl border border-red-300/40 px-4 py-3 text-sm text-red-200">Google Drive isn&apos;t connected yet, so galleries can&apos;t load files.</p>}
      {cal && <p className="mt-6 rounded-xl border border-red-300/40 px-4 py-3 text-sm text-red-200">{cal.message}</p>}
      <div className="mt-10 space-y-4">
        <AddProject packages={packages.map((p) => p.name)} />
        {old && <OldProjects folders={old} />}
        <Clients clients={clients} />
      </div>
      <div className="mt-12 space-y-14">
        {groups.map(([title, list]) => (
          <section key={title}>
            <h2 className="text-sm text-mist">{title} · {list.length}</h2>
            <div className="mt-4 space-y-3">
              {list.length ? list.map((p) => <ProjectRow key={p.id} p={p} />) : <p className="text-sm text-mist">None.</p>}
            </div>
          </section>
        ))}
      </div>
      <p className="mt-16 max-w-2xl text-sm text-mist">To deliver: put the finals in a folder inside <b>Avora Deliveries</b> on Google Drive (subfolders like Photos, Video and Social show as sections), paste that folder&apos;s link here, set status to Delivered and save. The client gets an email with a link to their gallery.</p>
      <SetPassword />
    </main>
  );
}
