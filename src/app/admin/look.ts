/** Admin colour per status: one quiet accent each, so the pipeline reads at a glance. */
export const tone: Record<string, { dot: string; text: string; bar: string; soft: string; label: string }> = {
  requested: { dot: "bg-amber-300", text: "text-amber-200", bar: "from-amber-300/70", soft: "bg-amber-300/10", label: "New request" },
  scheduled: { dot: "bg-sky-300", text: "text-sky-200", bar: "from-sky-300/70", soft: "bg-sky-300/10", label: "Scheduled" },
  shot: { dot: "bg-violet-300", text: "text-violet-200", bar: "from-violet-300/70", soft: "bg-violet-300/10", label: "Shot" },
  editing: { dot: "bg-fuchsia-300", text: "text-fuchsia-200", bar: "from-fuchsia-300/70", soft: "bg-fuchsia-300/10", label: "Editing" },
  monthly: { dot: "bg-sky-300", text: "text-sky-200", bar: "from-sky-300/70", soft: "bg-sky-300/10", label: "Monthly" },
  revision: { dot: "bg-orange-300", text: "text-orange-200", bar: "from-orange-300/70", soft: "bg-orange-300/10", label: "Revision" },
  delivered: { dot: "bg-emerald-300", text: "text-emerald-200", bar: "from-emerald-300/70", soft: "bg-emerald-300/10", label: "Delivered" },
  cancelled: { dot: "bg-zinc-500", text: "text-zinc-400", bar: "from-zinc-500/50", soft: "bg-zinc-500/10", label: "Cancelled" },
};
export const card = "rounded-3xl border border-line bg-coal/80";
export const field = "rounded-xl border border-line bg-ink px-3 py-2 text-sm outline-none transition-colors focus:border-silver";
