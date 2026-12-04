import { connection } from "next/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getViewer, projectForViewer, projectFiles } from "@/lib/data";
import { demoMode } from "@/lib/config";
import { StatusTrack, fmtDate } from "@/components/portal/Status";
import { Gallery, type GalleryGroup } from "@/components/portal/Gallery";
import { RevisionForm } from "@/components/portal/RevisionForm";
import { listings } from "@/content/site";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!(await getViewer())) redirect("/portal/login");
  const p = await projectForViewer(id); // clients see their own; admins see any
  if (!p) notFound();

  let groups: GalleryGroup[] = [];
  let filesError = false;
  try {
    const raw = await projectFiles(p);
    groups = raw.map((g) => ({
      folder: g.folder,
      files: g.files.map((f) => ({
        id: f.id, name: f.name, mimeType: f.mimeType, size: Number(f.size ?? 0),
        src: demoMode ? (f.mimeType.startsWith("video/") ? listings[0].video : "") : `/api/files/${p.id}/${f.id}`,
        thumb: demoMode ? "" : `/api/thumb/${p.id}/${f.id}`,
      })),
    }));
  } catch { filesError = true; }

  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-28 md:px-8 md:pt-36">
      <Link href="/portal" className="text-sm text-mist hover:text-ivory">← All projects</Link>
      <div className="mt-6 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">{p.package}{p.add_ons.length ? ` + ${p.add_ons.join(", ")}` : ""}</p>
          <h1 className="display mt-3 text-5xl md:text-7xl">{p.address}</h1>
          <p className="mt-3 text-mist">Shoot: {fmtDate(p.shoot_at)}</p>
        </div>
      </div>
      <div className="mt-10 max-w-2xl"><StatusTrack status={p.status} /></div>

      <section className="mt-16">
        {p.status !== "delivered" ? (
          <div className="rounded-2xl border border-line bg-coal p-8">
            <h2 className="text-xl">Your files will appear here</h2>
            <p className="mt-2 max-w-lg text-mist">As soon as your photos and films are ready, they show up on this page and we email you. We email you the moment they are ready.</p>
          </div>
        ) : filesError ? (
          <p className="rounded-2xl border border-line p-8 text-mist">We couldn&apos;t load your files right now. Refresh in a moment, or email drew@avoramedia.co.</p>
        ) : (
          <Gallery groups={groups} title={p.address} />
        )}
      </section>

      {p.status === "delivered" && (
        <section className="mt-20 max-w-2xl">
          <h2 className="text-xl">Need a change?</h2>
          <p className="mt-2 text-mist">Each film includes one round of revisions. Tell us what to adjust, with timestamps if you can.</p>
          <RevisionForm projectId={p.id} />
        </section>
      )}
    </main>
  );
}
