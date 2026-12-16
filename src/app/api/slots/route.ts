import { connection, type NextRequest } from "next/server";
import { appointments } from "@/lib/data";
import { geocode } from "@/lib/geo";
import { buildDays, coordsFrom, shootMinutes } from "@/lib/slots";
import { booking, bookableNames } from "@/content/site";

// Open start times for a given address and package, worked out around Drew's day (drive time + buffer).
export async function GET(req: NextRequest) {
  await connection();
  const q = req.nextUrl.searchParams;
  const pkg = q.get("package") ?? "";
  if (!bookableNames.includes(pkg)) return Response.json({ error: "Unknown package" }, { status: 400 });
  const address = (q.get("address") ?? "").slice(0, 300);
  const minutes = shootMinutes(pkg, q.get("large") === "1");
  const now = new Date();
  const given = coordsFrom(q.get("lat"), q.get("lon"));
  let at, appts;
  try {
    [at, appts] = await Promise.all([given ?? geocode(address), appointments(now, new Date(now.getTime() + (booking.daysAhead + 2) * 86400_000))]);
  } catch (e) {
    console.error("[slots] schedule unavailable", e);
    return Response.json({ error: "Schedule unavailable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
  return Response.json({ days: buildDays(appts, now, { at, minutes }), found: !!at, minutes }, { headers: { "cache-control": "private, no-store" } });
}
