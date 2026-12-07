import type { NextRequest } from "next/server";

// Address suggestions while typing, from Photon (free OpenStreetMap search), biased toward Maryland.
// Proxied here so results are cached and the browser never talks to a third party directly.
type Feature = { geometry: { coordinates: [number, number] }; properties: { housenumber?: string; street?: string; name?: string; city?: string; town?: string; village?: string; county?: string; state?: string; postcode?: string; countrycode?: string; osm_key?: string; type?: string } };
export type Suggestion = { label: string; lat?: number; lon?: number };

const cache = new Map<string, { at: number; list: Suggestion[] }>();

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 120);
  if (q.length < 4) return Response.json([]);
  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 3600_000) return Response.json(hit.list);
  const googleKey = process.env.GOOGLE_PLACES_KEY?.trim();
  if (googleKey) {
    const list = await google(q, googleKey);
    if (list.length) { cache.set(key, { at: Date.now(), list }); return Response.json(list); }
  }
  try {
    const u = new URL("https://photon.komoot.io/api/");
    u.search = new URLSearchParams({ q, limit: "6", lang: "en", lat: "39.3", lon: "-76.6", bbox: "-80.6,37.8,-74.9,40.8" }).toString();
    const r = await fetch(u, { headers: { "user-agent": "AvoraBooking/1.0" }, signal: AbortSignal.timeout(4000) });
    if (!r.ok) { console.error("[address] photon", r.status, await r.text().catch(() => "")); return Response.json([]); }
    const j = (await r.json()) as { features: Feature[] };
    // Many Maryland homes have no house number in OpenStreetMap yet: match the street and keep the number typed.
    const typedNumber = /^\s*(\d+[a-z]?)\s/i.exec(q)?.[1];
    const seen = new Set<string>();
    const list: Suggestion[] = [];
    for (const f of j.features) {
      const p = f.properties;
      if (p.countrycode && p.countrycode !== "US") continue;
      if (!p.housenumber && !p.street && p.osm_key !== "highway") continue; // skip towns, shops and other places
      const road = p.street ?? p.name;
      const street = [p.housenumber ?? (road ? typedNumber : undefined), road].filter(Boolean).join(" ");
      const place = p.city ?? p.town ?? p.village ?? p.county;
      const label = [street, place, [p.state === "Maryland" ? "MD" : p.state, p.postcode].filter(Boolean).join(" ")].filter(Boolean).join(", ");
      if (!street || seen.has(label)) continue;
      seen.add(label);
      list.push({ label, lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] });
    }
    cache.set(key, { at: Date.now(), list });
    return Response.json(list, { headers: { "cache-control": "public, max-age=3600" } });
  } catch (e) {
    console.error("[address] photon", e);
    return Response.json([]);
  }
}

/**
 * Google Places Autocomplete (New), used when GOOGLE_PLACES_KEY is set: much better house-number coverage than
 * OpenStreetMap. Free up to Google's monthly Autocomplete allowance. Gives labels only; the booking geocodes the address.
 */
async function google(q: string, apiKey: string): Promise<Suggestion[]> {
  try {
    const r = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
      method: "POST", signal: AbortSignal.timeout(4000),
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        input: q, includedRegionCodes: ["us"], includedPrimaryTypes: ["street_address", "premise", "subpremise", "route"],
        locationBias: { circle: { center: { latitude: 39.3, longitude: -76.6 }, radius: 50000 } },
      }),
    });
    if (!r.ok) { console.error("[address] google", r.status, await r.text().catch(() => "")); return []; }
    const j = (await r.json()) as { suggestions?: { placePrediction?: { text?: { text?: string } } }[] };
    const labels = (j.suggestions ?? []).map((x) => x.placePrediction?.text?.text?.replace(/, USA$/, "")).filter((t): t is string => !!t);
    // Avora shoots in Maryland: list Maryland matches first, then anything else.
    const md = (t: string) => /, (MD|Maryland)\b/.test(t);
    return [...labels.filter(md), ...labels.filter((t) => !md(t))].slice(0, 6).map((label) => ({ label }));
  } catch (e) {
    console.error("[address] google", e);
    return [];
  }
}
