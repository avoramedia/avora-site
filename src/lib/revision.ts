import type { Project } from "@/lib/data";

/** Change requests sent since the last delivery. */
export const openRevisions = (p: Project) =>
  p.status === "delivered" ? (p.revision_requests ?? []).filter((r) => !p.delivered_at || !r.created_at || r.created_at > p.delivered_at).length : 0;

/** A delivered project the client asked to change, until Drew re-delivers. */
export const inRevision = (p: Project) => openRevisions(p) > 0;
