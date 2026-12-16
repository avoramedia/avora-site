"use server";
import { createDeliveryFolder } from "@/lib/drive";
import { demoMode, env } from "@/lib/config";
import { supabaseAdmin, supabaseUser } from "@/lib/supabase/server";
import { appointments, findCode, getViewer } from "@/lib/data";
import { applyCode, clientRates, codeLabel, codeProblem, fmt, normCode, priceFor, type CodeTerms, type Rates } from "@/lib/pricing";
import { buildDays, coordsFrom, shootMinutes, type LatLon } from "@/lib/slots";
import { geocode } from "@/lib/geo";
import { lastCalendarError, lastEventLink, createEvent } from "@/lib/calendar";
import { esc, sendEmail } from "@/lib/email";
import { booking, bookingMenu } from "@/content/site";

export type ClientEvent = { title: string; start: string; end: string; location: string; details: string };
export type BookState = { ok: boolean; message: string; event?: ClientEvent } | null;

const sqftFor: Record<string, number> = { "Under 4,000 sq ft": 3999, "Over 4,000 sq ft (+$75)": 4001 };

/** Rates for whoever is booking: a signed-in client gets their own prices (admins booking for others don't). */
async function ratesFor(email: string): Promise<Rates> {
  const v = await getViewer().catch(() => null);
  if (!v?.client || v.isAdmin) return {};
  return (v.client.email ?? v.email).toLowerCase() === email ? clientRates(v.client) : {};
}

export type CodeCheck = { ok: true; terms: CodeTerms; label: string } | { ok: false; message: string };

/** Checks a discount code from the booking form (doesn't use it up; that happens on booking). */
export async function checkCode(raw: string): Promise<CodeCheck> {
  const c = await findCode(raw).catch(() => null);
  const problem = codeProblem(c);
  if (problem || !c) return { ok: false, message: problem ?? "That code isn't valid." };
  const terms = { code: c.code, percent_off: c.percent_off, amount_off: c.amount_off };
  return { ok: true, terms, label: codeLabel(terms) };
}

const HICCUP = "Our booking system is having a quick hiccup. Give it a minute and try again, or email drew@avoramedia.co and we'll book you in.";

/** Books the shoot. If the database or another service is briefly down, the visitor gets a clear "try again" instead of a dead form. */
export async function createBooking(prev: BookState, form: FormData): Promise<BookState> {
  try {
    return await book(prev, form);
  } catch (e) {
    console.error("[book] failed", e);
    return { ok: false, message: HICCUP };
  }
}

async function book(_: BookState, form: FormData): Promise<BookState> {
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const name = get("name"), email = get("email").toLowerCase(), phone = get("phone"), brokerage = get("brokerage");
  const address = get("address"), size = get("size"), pkg = get("package"), slot = get("slot"), notes = get("notes");
  const addOns = form.getAll("addons").map(String).filter((a) => booking.addOns.includes(a));

  const category = bookingMenu.find((c) => c.options.some((o) => o.name === pkg));
  if (!category) return { ok: false, message: "Choose what you'd like to book." };
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, message: "Add your name and a valid email." };
  const shoot = category.needsShoot && !category.options.find((o) => o.name === pkg)?.inquiry;
  if (shoot && address.length < 5) return { ok: false, message: category.askSize ? "Add the property address." : "Add where we're shooting." };
  let when: Date | null = null;
  if (shoot) {
    when = new Date(slot);
    if (isNaN(when.getTime()) || when.getTime() < Date.now() + booking.minNoticeHours * 3600_000) return { ok: false, message: "Pick an open time." };
  }

  // Price: the client's own rate if they have one, then any discount code.
  const codeRaw = normCode(get("code"));
  const code = codeRaw ? await findCode(codeRaw).catch(() => null) : null;
  if (codeRaw && codeProblem(code)) return { ok: false, message: `${codeProblem(code)} Remove it or try another.` };
  const listPrice = priceFor(pkg, await ratesFor(email));
  const price = listPrice == null ? null : applyCode(listPrice, code);
  const priceText = price == null ? "" : `${fmt(price)}${code ? ` (code ${code.code}, ${codeLabel(code)}, was ${fmt(listPrice!)})` : ""}`;

  const large = !!category.askSize && (sqftFor[size] ?? 0) > 4000;
  const minutes = shootMinutes(pkg, large);

  // What the client can add to their own calendar.
  const event: ClientEvent | undefined = when ? {
    title: `Avora Media shoot: ${pkg}`, start: when.toISOString(), end: new Date(when.getTime() + minutes * 60_000).toISOString(),
    location: address, details: `Your ${pkg} shoot with Avora Media. Track it and download your files at ${env.siteUrl}/portal`,
  } : undefined;

  if (demoMode) return { ok: true, message: `Preview mode: this would book ${pkg}${address ? ` at ${address}` : ""}.`, event };

  // Re-check the time against Drew's day right now, with drive time and buffer (someone may have just booked).
  let at: LatLon | null = null;
  if (when) {
    at = coordsFrom(form.get("lat"), form.get("lon")) ?? (await geocode(address));
    const now = new Date();
    const open = buildDays(await appointments(now, new Date(now.getTime() + (booking.daysAhead + 2) * 86400_000)), now, { at, minutes });
    if (!open.some((d) => d.slots.some((s) => s.iso === when!.toISOString()))) return { ok: false, message: "That time just stopped working with the schedule. Pick another." };
  }

  const db = supabaseAdmin();
  if (code) {
    const { data: counted, error: codeError } = await db.rpc("use_discount_code", { c: code.code });
    if (codeError || !counted) return { ok: false, message: "That code just ran out. Remove it or try another." };
  }
  const { data: existing } = await db.from("clients").select("id").eq("email", email).maybeSingle();
  let clientId = existing?.id as string | undefined;
  if (!clientId) {
    const { data, error } = await db.from("clients").insert({ email, name, phone: phone || null, brokerage: brokerage || null }).select("id").single();
    if (error) return { ok: false, message: HICCUP };
    clientId = data.id;
  }
  const eventId = when ? await createEvent({
    title: `${category.title}: ${pkg} · ${name}`, start: when, minutes, location: address || undefined,
    description: [`${name} · ${email}${phone ? ` · ${phone}` : ""}`, brokerage, addOns.length ? `Add-ons: ${addOns.join(", ")}` : "", notes ? `Notes: ${notes}` : "", "Booked on avoramedia.co"].filter(Boolean).join("\n"),
  }) : null;
  // Ready-made Drive folder (Avora Deliveries / client / address / Video) so delivery is just drop files in.
  const folderId = await createDeliveryFolder(name, address || `${category.title} ${new Date().toISOString().slice(0, 10)}`);
  const row = {
    calendar_event_id: eventId, drive_folder_id: folderId, lat: at?.lat ?? null, lon: at?.lon ?? null, duration_min: when ? minutes : null,
    client_id: clientId, address: address || `${category.title}: ${name}`, sqft: category.askSize ? sqftFor[size] ?? null : null,
    package: pkg, add_ons: addOns, ...(price != null ? { price } : {}), ...(code ? { discount_code: code.code } : {}), status: when ? "scheduled" : "requested" /* a picked time is a confirmed shoot */, shoot_at: when ? when.toISOString() : null, access_notes: notes || null,
  };
  let { error } = await db.from("projects").insert(row);
  // Before the pricing SQL is run there are no price columns: book anyway, the price is still in the email.
  if (error && /price|discount_code/.test(error.message)) {
    const rest: Record<string, unknown> = { ...row };
    delete rest.price; delete rest.discount_code;
    ({ error } = await db.from("projects").insert(rest));
  }
  if (error) return { ok: false, message: HICCUP };

  const whenText = when ? new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeStyle: "short", timeZone: "America/New_York" }).format(when) : "no time picked (request)";
  await sendEmail(env.notifyEmail, when ? `New booking${eventId ? " · on your calendar" : ""}: ${address}` : `New request: ${category.title} from ${name}`, `<p><b>${esc(name)}</b> (${esc(email)}${phone ? `, ${esc(phone)}` : ""}) booked <b>${esc(pkg)}</b>${addOns.length ? ` + ${esc(addOns.join(", "))}` : ""}${priceText ? ` · ${esc(priceText)}` : ""}.</p><p>${esc(address || "No location")}${category.askSize && size ? ` · ${esc(size)}` : ""}<br>${esc(whenText)}</p>${notes ? `<p>Notes: ${esc(notes)}</p>` : ""}${eventId ? `<p>📅 Added to your Google Calendar with a reminder 1 hour before.${lastEventLink ? ` <a href="${lastEventLink}">Open the event</a>` : ""}</p>` : ""}${when && !eventId ? `<p style="color:#b91c1c">Not added to your Google Calendar: ${esc(lastCalendarError || "unknown error")}</p>` : ""}<p><a href="${env.siteUrl}/admin">Open admin</a></p>`);
  // Portal access: a sign-in link to the client's email (creates their login on first use).
  await (await supabaseUser()).auth.signInWithOtp({ email, options: { emailRedirectTo: `${env.siteUrl}/auth/callback`, shouldCreateUser: true } });

  return { ok: true, event, message: when ? `You're booked for ${whenText}.${price != null ? ` Price: ${fmt(price)}.` : ""} We've emailed you a link to your client portal, where you'll track this project and download your files.` : "Thanks, we got your request. Drew will reach out within a day to plan it with you. We've also emailed you a link to your client portal." };
}
