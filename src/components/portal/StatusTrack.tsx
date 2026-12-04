"use client";
import { motion, useReducedMotion } from "motion/react";
import type { Status } from "@/lib/data";

const order: Status[] = ["requested", "scheduled", "shot", "editing", "delivered"];
const label: Record<Status, string> = { requested: "Requested", scheduled: "Scheduled", shot: "Shot", editing: "Editing", delivered: "Delivered", cancelled: "Cancelled" };
const ease = [0.2, 0.7, 0.2, 1] as const;

// Each step has its own little moment. The current step keeps playing; finished steps rest; later steps wait dimmed.
function Icon({ step, live, calm }: { step: Status; live: boolean; calm: boolean }) {
  const loop = live && !calm ? { repeat: Infinity, repeatDelay: 1.2 } : { repeat: 0 };
  const sw = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (step) {
    case "requested": // a paper plane takes off
      return (
        <motion.svg viewBox="0 0 24 24" className="h-5 w-5" {...sw}
          animate={live && !calm ? { x: [0, 3, 0], y: [0, -3, 0], rotate: [0, -8, 0] } : {}} transition={{ duration: 1.4, ease, ...loop }}>
          <path d="M21 3 3 10.5l7 2.5 2.5 7L21 3Z" /><path d="m10 13 4-4" />
        </motion.svg>
      );
    case "scheduled": // a check ticks onto the calendar
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" {...sw}>
          <rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 9.5h17M8 3v4M16 3v4" />
          <motion.path d="m9 14.5 2 2 4-4" initial={{ pathLength: calm ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, delay: 0.3, ease, ...loop }} />
        </svg>
      );
    case "shot": // the shutter fires
      return (
        <span className="relative">
          <svg viewBox="0 0 24 24" className="h-5 w-5" {...sw}>
            <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" /><circle cx="12" cy="13.5" r="3.5" />
          </svg>
          {live && !calm && <motion.span className="absolute inset-[-6px] rounded-full bg-ivory" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: [0, 0.55, 0], scale: [0.6, 1.3, 1.5] }} transition={{ duration: 0.6, ease: "easeOut", repeat: Infinity, repeatDelay: 1.8 }} />}
        </span>
      );
    case "editing": // a playhead scrubs the timeline
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" {...sw}>
          <rect x="3" y="14" width="18" height="5" rx="1.2" /><path d="M7 14v5M12 14v5M17 14v5" />
          <motion.g animate={live && !calm ? { x: [-6, 6, -6] } : {}} transition={{ duration: 2.4, ease: "easeInOut", repeat: live && !calm ? Infinity : 0 }}>
            <path d="M12 5v15" /><path d="m10 5 2 2 2-2z" fill="currentColor" />
          </motion.g>
        </svg>
      );
    case "delivered": // a check draws in and the badge glows
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" {...sw}>
          <motion.circle cx="12" cy="12" r="8.5" initial={{ pathLength: calm ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease }} />
          <motion.path d="m8.3 12.3 2.4 2.4 5-5" initial={{ pathLength: calm ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.7, ease }} />
        </svg>
      );
    default:
      return null;
  }
}

export function StatusTrack({ status }: { status: Status }) {
  const calm = !!useReducedMotion();
  if (status === "cancelled") return <span className="inline-flex items-center rounded-full bg-line px-3 py-1 text-xs text-mist">Cancelled</span>;
  const at = order.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-2" aria-label={`Status: ${label[status]}`}>
      {order.map((s, i) => {
        const done = i < at, live = i === at, ahead = i > at;
        return (
          <li key={s} aria-current={live ? "step" : undefined}>
            <motion.div
              className={`relative mb-3 grid h-10 w-10 place-items-center rounded-full border ${live ? "border-ivory text-ivory" : done ? "border-ivory/40 text-ivory/80" : "border-line text-mist/50"}`}
              initial={calm ? false : { opacity: 0, y: 8, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: i * 0.12, duration: 0.5, ease }}>
              {live && s === "delivered" && !calm && (
                <motion.span className="absolute inset-0 rounded-full" initial={{ boxShadow: "0 0 0 0 rgba(255,255,255,0.45)" }}
                  animate={{ boxShadow: ["0 0 0 0 rgba(255,255,255,0.45)", "0 0 0 14px rgba(255,255,255,0)"] }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 0.6 }} />
              )}
              {live && s !== "delivered" && !calm && (
                <motion.span className="absolute inset-[-4px] rounded-full border border-ivory/30" animate={{ opacity: [0.2, 0.7, 0.2] }} transition={{ duration: 2, repeat: Infinity }} />
              )}
              <Icon step={s} live={live || (s === "delivered" && done)} calm={calm || ahead} />
            </motion.div>
            <div className="h-1 overflow-hidden rounded-full bg-line">
              <motion.div className="h-full origin-left rounded-full bg-ivory" initial={{ scaleX: calm ? (i <= at ? 1 : 0) : 0 }} animate={{ scaleX: i <= at ? 1 : 0 }}
                transition={{ delay: 0.2 + i * 0.15, duration: 0.6, ease }} />
            </div>
            <p className={`mt-2 text-xs ${live ? "text-ivory" : "text-mist"}`}>{label[s]}</p>
          </li>
        );
      })}
    </ol>
  );
}
