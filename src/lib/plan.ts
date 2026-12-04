import type { Client, Project } from "@/lib/data";

type P = Pick<Project, "package" | "created_at" | "status">;
const monthKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: "America/New_York" }).format(d);

/** Reels counted toward this month's plan: any reel/monthly project created this month (Eastern), not cancelled. */
export function planUsage(c: Pick<Client, "monthly_reels" | "plan_since">, projects: P[], now = new Date()) {
  const total = c.monthly_reels ?? 0;
  const key = monthKey(now);
  const used = projects.filter((p) => p.status !== "cancelled" && /reel|monthly/i.test(p.package) && monthKey(new Date(p.created_at)) === key).length;
  const month = new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "America/New_York" }).format(now);
  const since = c.plan_since ? new Date(`${c.plan_since}T12:00:00Z`) : null;
  const minEnd = since ? new Date(Date.UTC(since.getUTCFullYear(), since.getUTCMonth() + 3, since.getUTCDate())) : null;
  return { total, used, left: Math.max(0, total - used), month, since, minEnd };
}
