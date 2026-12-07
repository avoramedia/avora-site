import "server-only";
import { demoMode } from "@/lib/config";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { LatLon } from "@/lib/slots";

// Address -> coordinates. With GOOGLE_PLACES_KEY set, Google first (it knows nearly every house); then the free
// US Census geocoder for street addresses, OpenStreetMap as a fallback for
// places like "Starbucks, Bel Air MD". Each lookup is cached in the database so it only happens once.
const memory = new Map<string, LatLon | null>();
const norm = (q: string) => q.trim().toLowerCase().replace(/\s+/g, " ");

async function census(q: string): Promise<LatLon | null> {
  const u = new URL("https://geocoding.geo.census.gov/geocoder/locations/onelineaddress");
  u.search = new URLSearchParams({ address: q, benchmark: "Public_AR_Current", format: "json" }).toString();
  const r = await fetch(u, { signal: AbortSignal.timeout(6000) });
  if (!r.ok) return null;
  const j = (await r.json()) as { result?: { addressMatches?: { coordinates: { x: number; y: number } }[] } };
  const c = j.result?.addressMatches?.[0]?.coordinates;
  return c ? { lat: c.y, lon: c.x } : null;
}

async function osm(q: string): Promise<LatLon | null> {
  const u = new URL("https://nominatim.openstreetmap.org/search");
  u.search = new URLSearchParams({ q, format: "json", limit: "1", countrycodes: "us" }).toString();
  const r = await fetch(u, { headers: { "user-agent": "AvoraBooking/1.0" }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) return null;
  const j = (await r.json()) as { lat: string; lon: string }[];
  return j[0] ? { lat: Number(j[0].lat), lon: Number(j[0].lon) } : null;
}

/**
 * Google: Autocomplete finds the place, Place Details (location only) gives its coordinates. Both calls share a
 * session token, so Google bills them as one Place Details Essentials request (free up to the monthly allowance).
 */
async function google(q: string, apiKey: string): Promise<LatLon | null> {
  const sessionToken = crypto.randomUUID();
  const r = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
    method: "POST", signal: AbortSignal.timeout(5000),
    headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({ input: q, sessionToken, includedRegionCodes: ["us"], locationBias: { circle: { center: { latitude: 39.3, longitude: -76.6 }, radius: 50000 } } }),
  });
  if (!r.ok) { console.error("[geo] google autocomplete", r.status, await r.text().catch(() => "")); return null; }
  const j = (await r.json()) as { suggestions?: { placePrediction?: { placeId?: string } }[] };
  const id = j.suggestions?.find((x) => x.placePrediction?.placeId)?.placePrediction?.placeId;
  if (!id) return null;
  const d = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}?sessionToken=${sessionToken}`, {
    signal: AbortSignal.timeout(5000), headers: { "x-goog-api-key": apiKey, "x-goog-fieldmask": "location" },
  });
  if (!d.ok) { console.error("[geo] google details", d.status, await d.text().catch(() => "")); return null; }
  const loc = ((await d.json()) as { location?: { latitude: number; longitude: number } }).location;
  return loc ? { lat: loc.latitude, lon: loc.longitude } : null;
}

export async function geocode(query: string | null | undefined): Promise<LatLon | null> {
  if (!query || query.trim().length < 4) return null;
  const key = norm(query);
  if (memory.has(key)) return memory.get(key)!;
  if (demoMode) return null;
  const db = supabaseAdmin();
  const { data: hit } = await db.from("geocodes").select("lat, lon").eq("query", key).maybeSingle();
  const googleKey = process.env.GOOGLE_PLACES_KEY?.trim();
  // A cached miss is retried when Google is available: it finds addresses the free geocoders couldn't.
  if (hit && (hit.lat != null || !googleKey)) { const v = hit.lat == null ? null : { lat: hit.lat, lon: hit.lon }; memory.set(key, v); return v; }
  let v: LatLon | null = null;
  if (googleKey) v = await google(query, googleKey).catch(() => null);
  if (!v) { try { v = (await census(query)) ?? (await osm(query)); } catch { v = null; } }
  memory.set(key, v);
  await db.from("geocodes").upsert({ query: key, lat: v?.lat ?? null, lon: v?.lon ?? null });
  return v;
}
