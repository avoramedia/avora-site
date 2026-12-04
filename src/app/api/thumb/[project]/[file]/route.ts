import { fileBelongsTo, projectForViewer } from "@/lib/data";
import { thumbnail } from "@/lib/drive";

export async function GET(req: Request, { params }: { params: Promise<{ project: string; file: string }> }) {
  const { project, file } = await params;
  const p = await projectForViewer(project);
  if (!p) return new Response("Not found", { status: 404 });
  const meta = await fileBelongsTo(file, p).catch(() => null);
  if (!meta?.thumbnailLink) return new Response("Not found", { status: 404 });
  const w = Math.min(1920, Math.max(200, Number(new URL(req.url).searchParams.get("w")) || 800));
  const r = await thumbnail(meta.thumbnailLink, w);
  if (!r.ok) return new Response("Unavailable", { status: 502 });
  return new Response(r.body, { headers: { "content-type": r.headers.get("content-type") ?? "image/jpeg", "cache-control": "private, max-age=86400" } });
}
