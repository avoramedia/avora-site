import "server-only";
import { demoMode } from "@/lib/config";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { LatLon } from "@/lib/slots";

// Address -> coordinates, free: US Census geocoder for street addresses, OpenStreetMap as a fallback for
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

export async function geocode(query: string | null | undefined): Promise<LatLon | null> {
  if (!query || query.trim().length < 4) return null;
  const key = norm(query);
  if (memory.has(key)) return memory.get(key)!;
  if (demoMode) return null;
  const db = supabaseAdmin();
  const { data: hit } = await db.from("geocodes").select("lat, lon").eq("query", key).maybeSingle();
  if (hit) { const v = hit.lat == null ? null : { lat: hit.lat, lon: hit.lon }; memory.set(key, v); return v; }
  let v: LatLon | null = null;
  try { v = (await census(query)) ?? (await osm(query)); } catch { v = null; }
  memory.set(key, v);
  await db.from("geocodes").upsert({ query: key, lat: v?.lat ?? null, lon: v?.lon ?? null });
  return v;
}
