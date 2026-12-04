"use client";
import type { Revision } from "@/lib/data";
import { clock, seekFilm } from "./clock";

export function RevisionList({ items }: { items: Revision[] }) {
  return (
    <ul className="mt-4 space-y-3">
      {items.map((r) => (
        <li key={r.id} className="rounded-2xl border border-line bg-coal p-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-mist">
            {r.file_id && r.at_seconds != null && (
              <button type="button" onClick={() => seekFilm(r.file_id!, r.at_seconds!)} className="press rounded-full bg-ivory px-2.5 py-1 font-medium text-ink" aria-label={`Play from ${clock(r.at_seconds)}`}>▶ {clock(r.at_seconds)}</button>
            )}
            {r.file_name && <span className="truncate">{r.file_name}</span>}
            <span>{new Date(r.created_at).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" })}</span>
          </div>
          <p className="mt-2 whitespace-pre-wrap">{r.body}</p>
        </li>
      ))}
    </ul>
  );
}
