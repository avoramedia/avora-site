import type { Project } from "@/lib/data";

/**
 * True when a project's files are held back until Drew marks it paid.
 * paid_at === undefined means the paid SQL hasn't been run yet: nothing is locked then, so nobody is cut off.
 */
export const isLocked = (p: Pick<Project, "paid_at">) => p.paid_at === null;

/** Files exist for the client to see: delivered, or a monthly plan with at least one reel done. */
export const hasFiles = (p: Pick<Project, "status" | "kind" | "reels_done">) => p.status === "delivered" || (p.kind === "monthly" && (p.reels_done ?? 0) > 0);

/** Where a sign-in should land: only portal pages, so the value can't send anyone off-site. */
export const safeNext = (raw: string | null | undefined) => (raw && /^\/portal\/projects\/[\w-]+$/.test(raw) ? raw : null);

/** Only links to the web are kept (Wave invoice links). */
export const cleanInvoiceUrl = (raw: string): string | null | false => {
  const s = raw.trim();
  if (!s) return null;
  try { const u = new URL(s); return u.protocol === "https:" ? u.toString() : false; } catch { return false; }
};
