// Google Calendar link: open booking times skip anything busy on Drew's calendar, and each booking becomes an event.
// Setup: Drew shares his calendar with the service account email ("Make changes to events") and sets GOOGLE_CALENDAR_ID.
import { env } from "@/lib/config";
import { googleToken } from "@/lib/drive";

const SCOPE = "https://www.googleapis.com/auth/calendar";
const API = "https://www.googleapis.com/calendar/v3";
export const calendarEnabled = () => Boolean(env.saEmail && env.saKey && env.calendarId);

export type Busy = { start: string; end: string };

export async function calendarBusy(from: Date, to: Date): Promise<Busy[]> {
  if (!calendarEnabled()) return [];
  try {
    const t = await googleToken(SCOPE);
    const r = await fetch(`${API}/freeBusy`, {
      method: "POST",
      headers: { authorization: `Bearer ${t}`, "content-type": "application/json" },
      body: JSON.stringify({ timeMin: from.toISOString(), timeMax: to.toISOString(), timeZone: "America/New_York", items: [{ id: env.calendarId }] }),
    });
    if (!r.ok) return [];
    const j = (await r.json()) as { calendars: Record<string, { busy?: Busy[] }> };
    return j.calendars?.[env.calendarId]?.busy ?? [];
  } catch {
    return []; // never block booking because Google is unreachable
  }
}

type EventInput = { title: string; start: Date; minutes: number; location?: string; description?: string };

const body = (e: EventInput) => ({
  summary: e.title,
  location: e.location,
  description: e.description,
  start: { dateTime: e.start.toISOString(), timeZone: "America/New_York" },
  end: { dateTime: new Date(e.start.getTime() + e.minutes * 60_000).toISOString(), timeZone: "America/New_York" },
});

export async function createEvent(e: EventInput): Promise<string | null> {
  if (!calendarEnabled()) return null;
  try {
    const t = await googleToken(SCOPE);
    const r = await fetch(`${API}/calendars/${encodeURIComponent(env.calendarId)}/events`, {
      method: "POST", headers: { authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify(body(e)),
    });
    return r.ok ? ((await r.json()) as { id: string }).id : null;
  } catch { return null; }
}

export async function moveEvent(id: string, e: EventInput) {
  if (!calendarEnabled()) return;
  const t = await googleToken(SCOPE);
  await fetch(`${API}/calendars/${encodeURIComponent(env.calendarId)}/events/${encodeURIComponent(id)}`, {
    method: "PATCH", headers: { authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify(body(e)),
  }).catch(() => {});
}

export async function deleteEvent(id: string) {
  if (!calendarEnabled()) return;
  const t = await googleToken(SCOPE);
  await fetch(`${API}/calendars/${encodeURIComponent(env.calendarId)}/events/${encodeURIComponent(id)}`, {
    method: "DELETE", headers: { authorization: `Bearer ${t}` },
  }).catch(() => {});
}
