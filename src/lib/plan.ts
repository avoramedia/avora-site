import type { Client, Project } from "@/lib/data";

type P = Pick<Project, "package" | "created_at" | "status" | "kind" | "plan_month" | "reels_total" | "reels_done">;
const TZ = "America/New_York";
const monthKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: TZ }).format(d);

/** "2026-12-01" for the Eastern month containing d. */
export const monthStart = (d: Date) => `${monthKey(d)}-01`;
/** "December 2026 · Monthly content" */
export const monthTitle = (d: Date) => `${new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: TZ }).format(d)} · Monthly content`;
export const isMonthly = (p: Pick<Project, "kind">) => p.kind === "monthly";
/** Listing videos are never part of a monthly plan. */
export const isListing = (pkg: string) => /walkthrough|house tour|listing/i.test(pkg);

/**
 * This month's plan progress. The month's Monthly content project is the source of truth (Drew sets which reel
 * they're on); before one exists, nothing is counted.
 */
export function planUsage(c: Pick<Client, "monthly_reels" | "plan_since">, projects: P[], now = new Date()) {
  const key = monthStart(now);
  const current = projects.find((p) => p.kind === "monthly" && p.plan_month === key && p.status !== "cancelled");
  const total = current?.reels_total ?? c.monthly_reels ?? 0;
  const used = Math.min(total, current?.reels_done ?? 0);
  const month = new Intl.DateTimeFormat("en-US", { month: "long", timeZone: TZ }).format(now);
  const since = c.plan_since ? new Date(`${c.plan_since}T12:00:00Z`) : null;
  const minEnd = since ? new Date(Date.UTC(since.getUTCFullYear(), since.getUTCMonth() + 3, since.getUTCDate())) : null;
  return { total, used, left: Math.max(0, total - used), month, since, minEnd, started: !!current };
}
