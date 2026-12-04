"use client";
import type { ClientEvent } from "./actions";

const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s: string) => s.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

// Lets the client put the shoot on their own calendar: Google directly, or an .ics file for Apple and Outlook.
export function AddToCalendar({ e }: { e: ClientEvent }) {
  const google = `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${stamp(e.start)}/${stamp(e.end)}`, details: e.details, location: e.location })}`;
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Avora Media//Booking//EN", "BEGIN:VEVENT",
    `UID:${stamp(e.start)}-${Math.random().toString(36).slice(2)}@avoramedia.co`, `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(e.start)}`, `DTEND:${stamp(e.end)}`, `SUMMARY:${icsText(e.title)}`, `LOCATION:${icsText(e.location)}`, `DESCRIPTION:${icsText(e.details)}`,
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:Avora Media shoot", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <a href={google} target="_blank" rel="noopener noreferrer" className="press shine rounded-full bg-ivory px-6 py-3 text-sm font-medium text-ink">Add to Google Calendar</a>
      <a href={`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`} download="avora-shoot.ics" className="press rounded-full border border-line px-6 py-3 text-sm hover:border-ivory">Apple / Outlook (.ics)</a>
    </div>
  );
}
