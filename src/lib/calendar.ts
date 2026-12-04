// Google Calendar link: open booking times skip anything busy on Drew's calendar, and each booking becomes an event.
// Setup: Drew shares his calendar with the service account email ("Make changes to events") and sets GOOGLE_CALENDAR_ID.
import { env } from "@/lib/config";
import { googleToken } from "@/lib/drive";

const SCOPE = "https://www.googleapis.com/auth/calendar";
const API = "https://www.googleapis.com/calendar/v3";
export const calendarEnabled = () => Boolean(env.saEmail && env.saKey && env.calendarId);

export type Busy = { start: string; end: string };

/** Quick health check shown on the admin page, so a sharing mistake is visible instead of silent. */
export async function calendarCheck(): Promise<{ ok: boolean; message: string } | null> {
  if (!calendarEnabled()) return { ok: false, message: "Google Calendar isn't connected yet (GOOGLE_CALENDAR_ID missing)." };
  try {
    const t = await googleToken(SCOPE);
    const r = await fetch(`${API}/calendars/${encodeURIComponent(env.calendarId)}`, { headers: { authorization: `Bearer ${t}` } });
    if (r.ok) return null;
    if (r.status === 404) return { ok: false, message: `Can't see the calendar "${env.calendarId}". Share it with ${env.saEmail} ("Make changes to events") and check GOOGLE_CALENDAR_ID.` };
    if (r.status === 403) return { ok: false, message: "Google refused calendar access. Make sure the Google Calendar API is enabled in the Avora Site Cloud project." };
    return { ok: false, message: `Google Calendar error ${r.status}.` };
  } catch (e) {
    return { ok: false, message: `Couldn't sign in to Google: ${(e as Error).message}. Check GOOGLE_SA_EMAIL and GOOGLE_SA_PRIVATE_KEY.` };
  }
}

export async function calendarBusy(from: Date, to: Date): Promise<Busy[]> {
  if (!calendarEnabled()) return [];
  try {
    const t = await googleToken(SCOPE);
    const r = await fetch(`${API}/freeBusy`, {
      method: "POST",
      headers: { authorization: `Bearer ${t}`, "content-type": "application/json" },
      body: JSON.stringify({ timeMin: from.toISOString(), timeMax: to.toISOString(), timeZone: "America/New_York", items: [{ id: env.calendarId }] }),
    });
    if (!r.ok) { console.error("calendar freeBusy", r.status, await r.text()); return []; }
    const j = (await r.json()) as { calendars: Record<string, { busy?: Busy[]; errors?: unknown[] }> };
    if (j.calendars?.[env.calendarId]?.errors) console.error("calendar freeBusy", JSON.stringify(j.calendars[env.calendarId].errors));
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
    if (!r.ok) { console.error("calendar insert", r.status, await r.text()); return null; }
    return ((await r.json()) as { id: string }).id;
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
