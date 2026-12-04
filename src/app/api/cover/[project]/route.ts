import { demoMode } from "@/lib/config";
import { projectForViewer } from "@/lib/data";
import { listFolder, thumbnail } from "@/lib/drive";
import { listings } from "@/content/site";

// Cover image for a project card: the first photo (or a film's frame) from its delivery folder.
const picked = new Map<string, { link: string | null; at: number }>();

export async function GET(req: Request, { params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const p = await projectForViewer(project);
  if (!p) return new Response("Not found", { status: 404 });
  if (demoMode) {
    const l = listings.find((x) => x.address === p.address);
    return l ? Response.redirect(new URL(`/media/${l.slug}.jpg`, req.url), 302) : new Response("None", { status: 404 });
  }
  if (!p.drive_folder_id || p.status !== "delivered") return new Response("None", { status: 404 });
  let hit = picked.get(p.id);
  if (!hit || Date.now() - hit.at > 30 * 60_000) {
    const files = (await listFolder(p.drive_folder_id).catch(() => [])).flatMap((g) => g.files);
    const f = files.find((x) => x.mimeType.startsWith("image/") && x.thumbnailLink) ?? files.find((x) => x.thumbnailLink);
    hit = { link: f?.thumbnailLink ?? null, at: Date.now() };
    picked.set(p.id, hit);
  }
  if (!hit.link) return new Response("None", { status: 404 });
  const r = await thumbnail(hit.link, 640);
  if (!r.ok) { picked.delete(p.id); return new Response("Unavailable", { status: 502 }); }
  return new Response(r.body, { headers: { "content-type": r.headers.get("content-type") ?? "image/jpeg", "cache-control": "private, max-age=86400" } });
}
