import type { NextRequest } from "next/server";

// Address suggestions while typing, from Photon (free OpenStreetMap search), biased toward Maryland.
// Proxied here so results are cached and the browser never talks to a third party directly.
type Feature = { geometry: { coordinates: [number, number] }; properties: { housenumber?: string; street?: string; name?: string; city?: string; town?: string; village?: string; county?: string; state?: string; postcode?: string; countrycode?: string } };
export type Suggestion = { label: string; lat: number; lon: number };

const cache = new Map<string, { at: number; list: Suggestion[] }>();

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 120);
  if (q.length < 4) return Response.json([]);
  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 3600_000) return Response.json(hit.list);
  try {
    const u = new URL("https://photon.komoot.io/api/");
    u.search = new URLSearchParams({ q, limit: "6", lang: "en", lat: "39.3", lon: "-76.6", bbox: "-80.6,37.8,-74.9,40.8" }).toString();
    for (const l of ["house", "street"]) u.searchParams.append("layer", l);
    const r = await fetch(u, { headers: { "user-agent": "AvoraBooking/1.0" }, signal: AbortSignal.timeout(4000) });
    if (!r.ok) return Response.json([]);
    const j = (await r.json()) as { features: Feature[] };
    const seen = new Set<string>();
    const list: Suggestion[] = [];
    for (const f of j.features) {
      const p = f.properties;
      if (p.countrycode && p.countrycode !== "US") continue;
      const street = [p.housenumber, p.street ?? p.name].filter(Boolean).join(" ");
      const place = p.city ?? p.town ?? p.village ?? p.county;
      const label = [street, place, [p.state === "Maryland" ? "MD" : p.state, p.postcode].filter(Boolean).join(" ")].filter(Boolean).join(", ");
      if (!street || seen.has(label)) continue;
      seen.add(label);
      list.push({ label, lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] });
    }
    cache.set(key, { at: Date.now(), list });
    return Response.json(list, { headers: { "cache-control": "public, max-age=3600" } });
  } catch {
    return Response.json([]);
  }
}
