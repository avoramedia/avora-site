// Signed links for delivered files: /files/<expiry>-<signature>/<driveFileId>/<filename>
//
// The portal page (which has already checked the viewer may see the project) signs each file link. The Worker
// entry (worker.ts) serves /files/ links straight from Google Drive without starting Next.js: a film plays as
// many range requests, and Next.js on every one of them ran past Cloudflare's free-plan CPU limit (error 1102).
// No path aliases here: worker.ts imports this file directly.

const enc = new TextEncoder();
const LIFETIME_S = 12 * 3600;

const b64url = (bytes: ArrayBuffer) => {
  let s = "";
  new Uint8Array(bytes).forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

async function hmac(secret: string, data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(`avora-media-links:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data))).slice(0, 32);
}

export async function signedFileLink(secret: string, fileId: string, name: string, now = Date.now()) {
  // Expiry rounded to the hour, so links (and the browser's cache of them) stay the same for a while.
  const exp = Math.ceil(now / 1000 / 3600) * 3600 + LIFETIME_S;
  const sig = await hmac(secret, `${fileId}.${exp}`);
  return `/files/${exp}-${sig}/${encodeURIComponent(fileId)}/${encodeURIComponent(name.replace(/[/\\]/g, "_"))}`;
}

/** Checks a /files/ path. Returns the file id and name when the link is genuine and not expired. */
export async function verifyFileLink(secret: string, pathname: string, now = Date.now()): Promise<{ fileId: string; name: string } | null> {
  const m = /^\/files\/(\d+)-([A-Za-z0-9_-]{32})\/([^/]+)\/([^/]+)$/.exec(pathname);
  if (!m) return null;
  const [, exp, sig, rawId, rawName] = m;
  if (Number(exp) * 1000 < now) return null;
  let fileId: string, name: string;
  try { fileId = decodeURIComponent(rawId); name = decodeURIComponent(rawName); } catch { return null; }
  const want = await hmac(secret, `${fileId}.${exp}`);
  if (want.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0 ? { fileId, name } : null;
}
