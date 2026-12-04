import type { Status } from "@/lib/data";

const order: Status[] = ["requested", "scheduled", "shot", "editing", "delivered"];
const label: Record<Status, string> = { requested: "Requested", scheduled: "Scheduled", shot: "Shot", editing: "Editing", delivered: "Delivered", cancelled: "Cancelled" };

export function StatusPill({ status }: { status: Status }) {
  const tone = status === "delivered" ? "bg-silver text-ink" : status === "cancelled" ? "bg-line text-mist" : "border border-line text-ivory";
  return <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs ${tone}`}>{label[status]}</span>;
}

export function StatusTrack({ status }: { status: Status }) {
  if (status === "cancelled") return <StatusPill status={status} />;
  const at = order.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-2" aria-label={`Status: ${label[status]}`}>
      {order.map((s, i) => (
        <li key={s}>
          <div className={`h-1 rounded-full ${i <= at ? "bg-silver" : "bg-line"}`} />
          <p className={`mt-2 text-xs ${i === at ? "text-ivory" : "text-mist"}`}>{label[s]}</p>
        </li>
      ))}
    </ol>
  );
}

export const fmtDate = (iso: string | null, withTime = true) =>
  iso ? new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}), timeZone: "America/New_York" }).format(new Date(iso)) : "To be scheduled";
