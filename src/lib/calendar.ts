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

export type CalEvent = { id: string; start: number; end: number; location: string | null };

/** Timed events on Drew's calendar (with locations), skipping all-day and "free" events. Never throws. */
export async function calendarEvents(from: Date, to: Date): Promise<CalEvent[]> {
  if (!calendarEnabled()) return [];
  try {
    const t = await googleToken(SCOPE);
    const out: CalEvent[] = [];
    let pageToken = "";
    do {
      const u = new URL(`${API}/calendars/${encodeURIComponent(env.calendarId)}/events`);
      u.search = new URLSearchParams({ timeMin: from.toISOString(), timeMax: to.toISOString(), singleEvents: "true", orderBy: "startTime", maxResults: "250", fields: "nextPageToken,items(id,start,end,location,transparency,status)", ...(pageToken ? { pageToken } : {}) }).toString();
      const r = await fetch(u, { headers: { authorization: `Bearer ${t}` } });
      if (!r.ok) { console.error("calendar events", r.status, await r.text()); return out; }
      const j = (await r.json()) as { nextPageToken?: string; items: { id: string; start: { dateTime?: string }; end: { dateTime?: string }; location?: string; transparency?: string; status?: string }[] };
      for (const e of j.items) {
        if (!e.start.dateTime || !e.end.dateTime || e.transparency === "transparent" || e.status === "cancelled") continue;
        out.push({ id: e.id, start: Date.parse(e.start.dateTime), end: Date.parse(e.end.dateTime), location: e.location ?? null });
      }
      pageToken = j.nextPageToken ?? "";
    } while (pageToken);
    return out;
  } catch {
    return [];
  }
}

type EventInput = { title: string; start: Date; minutes: number; location?: string; description?: string };

// Google Calendar's red ("Tomato", colorId 11): the color Drew uses for shoots.
export const SHOOT_COLOR = "11";

const body = (e: EventInput) => ({
  summary: e.title,
  colorId: SHOOT_COLOR,
  location: e.location,
  description: e.description,
  start: { dateTime: e.start.toISOString(), timeZone: "America/New_York" },
  end: { dateTime: new Date(e.start.getTime() + e.minutes * 60_000).toISOString(), timeZone: "America/New_York" },
  // Phone/desktop alert an hour before every shoot (Drew's ask), instead of the calendar's default.
  reminders: { useDefault: false, overrides: [{ method: "popup", minutes: REMINDER_MIN }] },
});
export const REMINDER_MIN = 60;

/** Link to the last event createEvent added, for the "it's on your calendar" email. */
export let lastEventLink = "";

/** Why the last createEvent failed, in Google's words, so Admin can show it. */
export let lastCalendarError = "";

export async function createEvent(e: EventInput): Promise<string | null> {
  lastCalendarError = ""; lastEventLink = "";
  if (!calendarEnabled()) { lastCalendarError = "GOOGLE_CALENDAR_ID isn't set in Vercel."; return null; }
  try {
    const t = await googleToken(SCOPE);
    const r = await fetch(`${API}/calendars/${encodeURIComponent(env.calendarId)}/events`, {
      method: "POST", headers: { authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify(body(e)),
    });
    if (!r.ok) {
      const text = await r.text();
      console.error("calendar insert", r.status, text);
      let msg = text; try { msg = (JSON.parse(text) as { error?: { message?: string } }).error?.message ?? text; } catch {}
      lastCalendarError = r.status === 403 || r.status === 404
        ? `Google says: "${msg}". The calendar must be shared with ${env.saEmail} with "Make changes to events" (not just "See all event details").`
        : `Google says (${r.status}): ${msg}`;
      return null;
    }
    const ev = (await r.json()) as { id: string; htmlLink?: string };
    lastEventLink = ev.htmlLink ?? "";
    return ev.id;
  } catch (err) { lastCalendarError = `Couldn't reach Google: ${(err as Error).message}`; return null; }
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
