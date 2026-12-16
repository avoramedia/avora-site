// Google Drive access through a service account, using Web Crypto so it runs on Cloudflare Workers and Node alike.
// Drew shares his "Avora Deliveries" Drive folder with the service account (Viewer). Clients never touch Drive:
// every list, preview and download goes through avoramedia.co.
import { driveEnabled, env } from "@/lib/config";

export type DriveFile = {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  thumbnailLink?: string;
  videoMediaMetadata?: { width?: number; height?: number; durationMillis?: string };
  imageMediaMetadata?: { width?: number; height?: number };
  parents?: string[];
};

const cache = new Map<string, { token: string; exp: number }>();

const b64url = (buf: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof buf === "string" ? new TextEncoder().encode(buf) : new Uint8Array(buf as ArrayBuffer);
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

/** OAuth access token for the service account. Shared with the Calendar helper. */
export async function googleToken(scope = "https://www.googleapis.com/auth/drive.readonly"): Promise<string> {
  const hit = cache.get(scope);
  if (hit && hit.exp > Date.now() + 60_000) return hit.token;
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: env.saEmail,
    scope,
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const pem = env.saKey.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${header}.${claim}`));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${header}.${claim}.${b64url(sig)}` }),
  });
  if (!res.ok) throw new Error(`Google auth failed: ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cache.set(scope, { token: j.access_token, exp: Date.now() + j.expires_in * 1000 });
  return j.access_token;
}

const FIELDS = "id,name,mimeType,size,thumbnailLink,videoMediaMetadata,imageMediaMetadata,parents";

const FOLDER = "application/vnd.google-apps.folder";

/** Runs a Drive search and returns every page of results. */
async function search(query: string): Promise<DriveFile[]> {
  const t = await googleToken();
    const out: DriveFile[] = [];
    let pageToken = "";
    do {
      const u = new URL("https://www.googleapis.com/drive/v3/files");
      u.searchParams.set("q", query);
      u.searchParams.set("fields", `nextPageToken,files(${FIELDS})`);
      if (query.includes(" in parents")) u.searchParams.set("orderBy", "folder,name");
      u.searchParams.set("pageSize", "1000");
      u.searchParams.set("supportsAllDrives", "true");
      u.searchParams.set("includeItemsFromAllDrives", "true");
      if (pageToken) u.searchParams.set("pageToken", pageToken);
      const r = await fetch(u, { headers: { authorization: `Bearer ${t}` } });
      if (!r.ok) throw new Error(`Drive list failed: ${r.status}`);
      const j = (await r.json()) as { files: DriveFile[]; nextPageToken?: string };
      out.push(...j.files);
      pageToken = j.nextPageToken ?? "";
    } while (pageToken);
    return out;
}

const children = (parent: string) => search(`'${parent.replace(/'/g, "")}' in parents and trashed = false`);

/** Lists files in a folder, including one level of subfolders (e.g. "Photos", "Video", "Social"). */
export async function listFolder(folderId: string): Promise<{ folder: string; files: DriveFile[] }[]> {
  const q = children;
  const top = await q(folderId);
  const groups: { folder: string; files: DriveFile[] }[] = [];
  const loose = top.filter((f) => f.mimeType !== "application/vnd.google-apps.folder");
  if (loose.length) groups.push({ folder: "Files", files: loose });
  for (const sub of top.filter((f) => f.mimeType === "application/vnd.google-apps.folder")) {
    const files = (await q(sub.id)).filter((f) => f.mimeType !== "application/vnd.google-apps.folder");
    if (files.length) groups.push({ folder: sub.name, files });
  }
  return groups;
}

export async function getFile(fileId: string): Promise<DriveFile> {
  const t = await googleToken();
  const r = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=${FIELDS}&supportsAllDrives=true`, { headers: { authorization: `Bearer ${t}` } });
  if (!r.ok) throw new Error(`Drive get failed: ${r.status}`);
  return r.json();
}

/** Streams a file's bytes, passing through Range so videos can seek. */
export async function streamFile(fileId: string, range?: string | null) {
  const t = await googleToken();
  const headers: Record<string, string> = { authorization: `Bearer ${t}` };
  if (range) headers.range = range;
  return fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`, { headers });
}

/** Fetches a Drive thumbnail at a given width (Drive's thumbnailLink accepts =s<size>). */
export async function thumbnail(link: string, width = 800) {
  const t = await googleToken();
  return fetch(link.replace(/=s\d+$/, `=s${width}`), { headers: { authorization: `Bearer ${t}` } });
}

/** Accepts a pasted Drive folder link or a bare id. */
export function folderIdFrom(input: string): string | null {
  const s = input.trim();
  const m = s.match(/folders\/([A-Za-z0-9_-]{10,})/) || s.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{10,}$/.test(s) ? s : null;
}

// Subfolder names that mean "this folder is one project" rather than "a client's folder of projects".
const PART = /^(photos?|pics|images|videos?|films?|social|reels?|shorts?|drone|aerials?|edits?|finals?|raw|exports?|mls|branded|unbranded|vertical|horizontal|4k|1080p?)\b/i;

export type Unlinked = { id: string; name: string; group: string | null };

/**
 * Folders under the shared delivery folder(s) that aren't linked to a project yet.
 * A folder with files (or Photos/Video-style subfolders) is a project; a folder of folders is a client
 * (e.g. "Jody Buck" holding one folder per address), and its subfolders are offered with that name.
 */
export async function unlinkedFolders(linked: Set<string>, limit = 200): Promise<Unlinked[]> {
  const roots = await search(`sharedWithMe and mimeType = '${FOLDER}' and trashed = false`);
  const out: Unlinked[] = [];
  const isProject = (items: DriveFile[]) =>
    items.some((f) => f.mimeType !== FOLDER) || items.filter((f) => f.mimeType === FOLDER).every((f) => PART.test(f.name));
  const tops = (await Promise.all(roots.map((r) => children(r.id)))).flat().filter((f) => f.mimeType === FOLDER).slice(0, limit);
  const insides = await Promise.all(tops.map((t) => children(t.id)));
  tops.forEach((top, i) => {
    const inside = insides[i];
    if (isProject(inside)) { if (!linked.has(top.id)) out.push({ id: top.id, name: top.name, group: null }); return; }
    for (const sub of inside.filter((f) => f.mimeType === FOLDER)) if (!linked.has(sub.id)) out.push({ id: sub.id, name: sub.name, group: top.name });
  });
  return out;
}

/**
 * Sets up the delivery folder for a new booking inside Avora Deliveries:
 * Avora Deliveries / Client name / Address / Video. Reuses folders that already exist with the same name.
 * Needs the service account to be an Editor on Avora Deliveries. Returns the address folder id, or null on any failure
 * (a booking never fails because of Drive).
 */
export async function createDeliveryFolder(client: string, address: string, subfolders = ["Video"]): Promise<string | null> {
  if (!driveEnabled) return null;
  try {
    const t = await googleToken("https://www.googleapis.com/auth/drive");
    const clean = (s: string) => s.replace(/[\\/]/g, "-").replace(/\s+/g, " ").trim().slice(0, 120);
    const ensure = async (name: string, parent: string) => {
      const q = `'${parent}' in parents and name = '${name.replace(/\\/g, "").replace(/'/g, "\\'")}' and mimeType = '${FOLDER}' and trashed = false`;
      const found = (await search(q))[0];
      if (found) return found.id;
      const r = await fetch("https://www.googleapis.com/drive/v3/files?supportsAllDrives=true&fields=id", {
        method: "POST", headers: { authorization: `Bearer ${t}`, "content-type": "application/json" },
        body: JSON.stringify({ name, mimeType: FOLDER, parents: [parent] }),
      });
      if (!r.ok) throw new Error(`Drive create failed: ${r.status} ${await r.text()}`);
      return ((await r.json()) as { id: string }).id;
    };
    const root = await deliveriesRoot();
    if (!root) throw new Error("Avora Deliveries folder not found (share it with the service account as Editor)");
    const clientFolder = await ensure(clean(client) || "Clients", root);
    const folder = await ensure(clean(address) || "New project", clientFolder);
    await Promise.all(subfolders.map((s) => ensure(s, folder)));
    return folder;
  } catch (e) {
    console.error("[drive] delivery folder", e);
    return null;
  }
}

/** Adds a subfolder (e.g. "Reel 5") inside a project's Drive folder if it isn't there yet. Returns false if Drive is off or it failed. */
export async function addSubfolder(parent: string, name: string): Promise<boolean> {
  if (!driveEnabled) return false;
  try {
    const t = await googleToken("https://www.googleapis.com/auth/drive");
    const q = `'${parent}' in parents and name = '${name.replace(/\\/g, "").replace(/'/g, "\\'")}' and mimeType = '${FOLDER}' and trashed = false`;
    if ((await search(q))[0]) return true;
    const r = await fetch("https://www.googleapis.com/drive/v3/files?supportsAllDrives=true&fields=id", {
      method: "POST", headers: { authorization: `Bearer ${t}`, "content-type": "application/json" },
      body: JSON.stringify({ name, mimeType: FOLDER, parents: [parent] }),
    });
    if (!r.ok) throw new Error(`Drive create failed: ${r.status} ${await r.text()}`);
    return true;
  } catch (e) {
    console.error("[drive] subfolder", e);
    return false;
  }
}

/** The shared "Avora Deliveries" folder (or GOOGLE_DELIVERIES_FOLDER_ID if set). */
async function deliveriesRoot(): Promise<string | null> {
  const fixed = process.env.GOOGLE_DELIVERIES_FOLDER_ID?.trim();
  if (fixed) return folderIdFrom(fixed);
  const shared = await search(`sharedWithMe and mimeType = '${FOLDER}' and trashed = false`);
  return (shared.find((f) => /avora deliveries/i.test(f.name)) ?? (shared.length === 1 ? shared[0] : null))?.id ?? null;
}
