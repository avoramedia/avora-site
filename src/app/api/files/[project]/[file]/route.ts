import type { NextRequest } from "next/server";
import { fileBelongsTo, projectAccess } from "@/lib/data";
import { streamFile } from "@/lib/drive";

// Streams a delivered file from Google Drive through avoramedia.co. Clients never see Drive.
export async function GET(req: NextRequest, { params }: { params: Promise<{ project: string; file: string }> }) {
  const { project, file } = await params;
  const access = await projectAccess(project);
  if (!access) return new Response("Not found", { status: 404 });
  if (!access.filesOk) return new Response("These files unlock once the invoice is paid.", { status: 403 });
  const { p } = access;
  const meta = await fileBelongsTo(file, p).catch(() => null);
  if (!meta) return new Response("Not found", { status: 404 });

  const upstream = await streamFile(file, req.headers.get("range"));
  if (!upstream.ok && upstream.status !== 206) return new Response("Unavailable", { status: 502 });

  const headers = new Headers();
  for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  headers.set("content-type", meta.mimeType);
  headers.set("accept-ranges", "bytes");
  headers.set("cache-control", "private, max-age=3600");
  const safe = meta.name.replace(/[^\w .()-]/g, "_");
  const kind = req.nextUrl.searchParams.has("download") ? "attachment" : "inline";
  headers.set("content-disposition", `${kind}; filename="${safe}"; filename*=UTF-8''${encodeURIComponent(meta.name)}`);
  return new Response(upstream.body, { status: upstream.status, headers });
}
