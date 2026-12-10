"use server";
import { revalidatePath } from "next/cache";
import { demoMode, env } from "@/lib/config";
import { getViewer, type Status } from "@/lib/data";
import { supabaseAdmin } from "@/lib/supabase/server";
import { createDeliveryFolder, folderIdFrom, listFolder } from "@/lib/drive";
import { esc, sendEmail } from "@/lib/email";
import { fromEasternLocal, shootMinutes } from "@/lib/slots";
import { calendarEnabled, createEvent, deleteEvent, lastCalendarError, moveEvent } from "@/lib/calendar";
import { booking, bookableNames } from "@/content/site";
import { normCode } from "@/lib/pricing";
import { monthStart, monthTitle } from "@/lib/plan";
import { cleanInvoiceUrl } from "@/lib/paid";

const STATUSES: Status[] = ["requested", "scheduled", "shot", "editing", "delivered", "cancelled"];

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Finds the client by email, or by name when no email is given yet; creates them if new. */
async function findOrCreateClient(db: ReturnType<typeof supabaseAdmin>, name: string, email: string | null) {
  const q = db.from("clients").select("id, email");
  const { data: found } = email ? await q.eq("email", email).maybeSingle() : await q.ilike("name", name).order("created_at").limit(1).maybeSingle();
  if (found) return found;
  const { data } = await db.from("clients").insert({ email, name }).select("id, email").single();
  return data;
}

async function requireAdmin() {
  const v = await getViewer();
  if (!v?.isAdmin) throw new Error("Not allowed");
}

export async function updateProject(id: string, _: unknown, form: FormData) {
  await requireAdmin();
  if (demoMode) return { ok: true, message: "Saved (preview mode, nothing stored)." };
  const picked = String(form.get("status"));
  const wasRevision = form.get("was_revision") === "1";
  // "revision" isn't stored: it means delivered with an open change request. Picking Delivered again closes it.
  const status = (picked === "revision" ? "delivered" : picked) as Status;
  const redeliver = wasRevision && picked === "delivered";
  if (!STATUSES.includes(status)) return { ok: false, message: "Bad status." };
  const shootLocal = String(form.get("shoot_at") ?? "");
  const folderRaw = String(form.get("drive") ?? "").trim();
  const folder = folderRaw ? folderIdFrom(folderRaw) : null;
  if (folderRaw && !folder) return { ok: false, message: "That doesn't look like a Drive folder link." };
  const invoiceUrl = form.has("invoice") ? cleanInvoiceUrl(String(form.get("invoice") ?? "")) : undefined;
  if (invoiceUrl === false) return { ok: false, message: "The invoice link should start with https:// (copy it from Wave)." };

  if (folder) {
    try { await listFolder(folder); } catch {
      return { ok: false, message: "Can't open that folder. Make sure it's inside the shared Avora Deliveries folder." };
    }
  }

  const db = supabaseAdmin();
  const { data: before } = await db.from("projects").select("*, clients(email, name)").eq("id", id).single();
  const patch: Record<string, unknown> = { status, drive_folder_id: folder };
  if (invoiceUrl !== undefined) patch.invoice_url = invoiceUrl;
  const shoot = shootLocal ? fromEasternLocal(shootLocal) : null;
  if (shoot) patch.shoot_at = shoot.toISOString();
  if ((status === "delivered" && before?.status !== "delivered") || redeliver) patch.delivered_at = new Date().toISOString();
  const { error } = await db.from("projects").update(patch).eq("id", id);
  if (error) return { ok: false, message: /invoice_url/.test(error.message) ? PAID_SQL_HINT : "Save failed." };
  const unpaid = before?.paid_at === null; // undefined = paid SQL not run yet: nothing is locked
  const invoice = invoiceUrl !== undefined ? invoiceUrl : (before?.invoice_url as string | null | undefined) ?? null;

  const client = (before?.clients as unknown as { email: string | null; name: string } | null) ?? null;
  let calendarFailed = false;
  // Keep Drew's Google Calendar in step with time changes and cancellations.
  if (before?.calendar_event_id) {
    if (status === "cancelled") await deleteEvent(before.calendar_event_id);
    else if (shoot && shoot.toISOString() !== new Date(before.shoot_at ?? 0).toISOString())
      await moveEvent(before.calendar_event_id, { title: `${before.package} · ${client?.name ?? ""}`, start: shoot, minutes: shootMinutes(before.package, (before.sqft ?? 0) > 4000), location: before.address });
  } else if (shoot && status !== "cancelled" && calendarEnabled()) {
    // Projects added by hand get a calendar event as soon as they have a shoot time.
    const eventId = await createEvent({ title: `${before?.package} · ${client?.name ?? ""}`, start: shoot, minutes: shootMinutes(before?.package ?? "", (before?.sqft ?? 0) > 4000), location: before?.address, description: client?.email ?? undefined });
    if (eventId) await db.from("projects").update({ calendar_event_id: eventId }).eq("id", id);
    else calendarFailed = true;
  }
  const justDelivered = status === "delivered" && before?.status !== "delivered";
  if (client?.email && redeliver) {
    await sendEmail(client.email, `Your revision is ready: ${before!.address}`,
      `<p>Hi ${esc(client.name.split(" ")[0])},</p><p>Your changes for <b>${esc(before!.address)}</b> are done.</p><p><a href="${env.siteUrl}/portal/projects/${id}">See the updated files</a></p><p>Avora Media</p>`);
  }
  if (client?.email && justDelivered) {
    await sendEmail(client.email, `Your files are ready: ${before!.address}`, unpaid
      ? `<p>Hi ${esc(client.name.split(" ")[0])},</p><p>Your photos and films for <b>${esc(before!.address)}</b> are ready. They unlock in your portal once your invoice is paid.</p><p>${invoice ? `<a href="${esc(invoice)}">Pay invoice</a> · ` : ""}<a href="${env.siteUrl}/portal/projects/${id}">Your portal</a></p><p>We'll email you again the moment they're unlocked.</p><p>Avora Media</p>`
      : `<p>Hi ${esc(client.name.split(" ")[0])},</p><p>Your photos and films for <b>${esc(before!.address)}</b> are ready.</p><p><a href="${env.siteUrl}/portal/projects/${id}">View and download in your portal</a></p><p>Avora Media</p>`);
  }
  revalidatePath("/admin");
  if (calendarFailed) return { ok: false, message: `Saved, but the calendar event wasn't created. ${lastCalendarError}` };
  if (redeliver) return { ok: true, message: client?.email ? "Revision delivered. Client emailed." : "Revision delivered." };
  return { ok: true, message: justDelivered ? (client?.email ? `Delivered. Client emailed${unpaid ? " (locked until you mark it paid)" : ""}.` : "Delivered. No email on file, so nobody was emailed.") : "Saved." };
}

const PAID_SQL_HINT = "Run the paid SQL in Supabase first (supabase/paid.sql).";

/**
 * Drew's manual Paid switch (Wave can't tell the site). On: the client's files unlock and, if there's something to
 * see, they get a "ready" email. Off: the files lock again. Also used to unlock early for trusted clients.
 */
export async function setPaid(id: string, paid: boolean) {
  await requireAdmin();
  if (demoMode) return { ok: true, message: paid ? "Marked paid (preview mode, nothing stored)." : "Locked again (preview mode, nothing stored)." };
  const db = supabaseAdmin();
  const { data: p, error } = await db.from("projects").update({ paid_at: paid ? new Date().toISOString() : null }).eq("id", id)
    .select("address, status, kind, reels_done, clients(name, email)").single();
  if (error || !p) return { ok: false, message: error && /paid_at/.test(error.message) ? PAID_SQL_HINT : "Couldn't save. Try again." };
  revalidatePath("/admin"); revalidatePath("/portal");
  if (!paid) return { ok: true, message: "Locked. The client can't play or download these files until you mark it paid." };
  const ready = p.status === "delivered" || (p.kind === "monthly" && (p.reels_done ?? 0) > 0);
  const c = p.clients as unknown as { name: string; email: string | null } | null;
  if (!ready) return { ok: true, message: "Marked paid. The files will be open as soon as you deliver them." };
  if (!c?.email) return { ok: true, message: "Unlocked. No email on file, so nobody was emailed." };
  await sendEmail(c.email, `Your files are unlocked: ${p.address}`,
    `<p>Hi ${esc(c.name.split(" ")[0])},</p><p>Thanks! Your photos and films for <b>${esc(p.address)}</b> are unlocked and ready.</p><p><a href="${env.siteUrl}/portal/projects/${id}">Watch and download in your portal</a></p><p>Avora Media</p>`);
  return { ok: true, message: "Unlocked. Client emailed that their files are ready." };
}

export async function addProject(_: unknown, form: FormData) {
  await requireAdmin();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const name = String(form.get("name") ?? "").trim();
  const address = String(form.get("address") ?? "").trim();
  const pkg = String(form.get("package") ?? "").trim() || "Custom";
  const clientId = String(form.get("client_id") ?? "").trim();
  if (pkg === "Monthly content") {
    if (!clientId) return { ok: false, message: "Pick the client first (add them, then set their plan under Clients)." };
    if (demoMode) return { ok: true, message: "Started this month (preview mode, nothing stored)." };
    const r = await openMonth(supabaseAdmin(), clientId);
    revalidatePath("/admin");
    return r;
  }
  if (!address) return { ok: false, message: "Add the address." };
  if (!clientId && !name) return { ok: false, message: "Pick a client or type the new client's name." };
  if (email && !EMAIL.test(email)) return { ok: false, message: "That email doesn't look right." };
  if (demoMode) return { ok: true, message: "Added (preview mode, nothing stored)." };
  const db = supabaseAdmin();
  const c = clientId ? (await db.from("clients").select("id, email, name").eq("id", clientId).maybeSingle()).data : await findOrCreateClient(db, name, email || null);
  if (!c) return { ok: false, message: "Couldn't create client." };
  const folderId = await createDeliveryFolder(name || (c as { name?: string }).name || "Clients", address);
  const { error } = await db.from("projects").insert({ client_id: c.id, address, package: pkg, status: "scheduled", drive_folder_id: folderId });
  if (error) return { ok: false, message: "Couldn't add project." };
  revalidatePath("/admin");
  return { ok: true, message: c.email ? "Project added. The client can sign in with their email." : "Project added. Add their email under Clients when you have it." };
}

/** Links old Drive folders to a client as delivered projects (no emails sent). */
export async function linkFolders(_: unknown, form: FormData) {
  await requireAdmin();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const name = String(form.get("name") ?? "").trim();
  const ids = form.getAll("folder").map(String).filter(Boolean);
  if (!name) return { ok: false, message: "Add the client's name." };
  if (email && !EMAIL.test(email)) return { ok: false, message: "That email doesn't look right." };
  if (!ids.length) return { ok: false, message: "Nothing selected." };
  if (demoMode) return { ok: true, message: `Linked ${ids.length} (preview mode, nothing stored).` };
  const db = supabaseAdmin();
  const c = await findOrCreateClient(db, name, email || null);
  if (!c) return { ok: false, message: "Couldn't create the client." };
  const { data: already } = await db.from("projects").select("drive_folder_id").in("drive_folder_id", ids);
  const taken = new Set((already ?? []).map((r) => r.drive_folder_id));
  const now = new Date().toISOString();
  const rows = ids.filter((id) => !taken.has(id)).map((id) => ({
    client_id: c!.id, drive_folder_id: id, address: String(form.get(`address:${id}`) ?? "").trim() || "Past project",
    package: "Past project", status: "delivered" as const, delivered_at: now,
  }));
  // Past work is already paid for. Only set paid_at once the paid SQL has added the column.
  const { error: paidCol } = await db.from("projects").select("paid_at").limit(1);
  const linked = paidCol ? rows : rows.map((r) => ({ ...r, paid_at: now }));
  if (rows.length) {
    const { error } = await db.from("projects").insert(linked);
    if (error) return { ok: false, message: "Couldn't link them. Try again." };
  }
  revalidatePath("/admin");
  return { ok: true, message: `Linked ${rows.length} ${rows.length === 1 ? "project" : "projects"} to ${name}. ${c.email ? `They'll see ${rows.length === 1 ? "it" : "them"} next time they sign in.` : "Add their email under Clients when you're ready."}` };
}

/** Sets or changes a client's email. Their portal login follows the new address. */
export async function updateClientEmail(id: string, _: unknown, form: FormData) {
  await requireAdmin();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (email && !EMAIL.test(email)) return { ok: false, message: "That email doesn't look right." };
  if (demoMode) return { ok: true, message: "Saved (preview mode, nothing stored)." };
  const db = supabaseAdmin();
  if (email) {
    const { data: other } = await db.from("clients").select("name").eq("email", email).neq("id", id).maybeSingle();
    if (other) return { ok: false, message: `${other.name} already uses that email.` };
  }
  const { error } = await db.from("clients").update({ email: email || null }).eq("id", id);
  if (error) return { ok: false, message: "Couldn't save. Try again." };
  revalidatePath("/admin");
  return { ok: true, message: email ? "Saved. They can sign in with this email now." : "Email removed." };
}

/** Puts an already-booked shoot on Drew's Google Calendar (for bookings made before the calendar was connected, or after a failure). */
export async function addToCalendar(id: string, _: unknown, __?: FormData) {
  await requireAdmin();
  if (demoMode) return { ok: true, message: "Added to your calendar (preview mode, nothing stored)." };
  const db = supabaseAdmin();
  const { data: p } = await db.from("projects").select("address, package, sqft, shoot_at, duration_min, calendar_event_id, access_notes, clients(name, email, phone)").eq("id", id).single();
  if (!p?.shoot_at) return { ok: false, message: "Set a shoot date first." };
  if (p.calendar_event_id) return { ok: true, message: "Already on your calendar." };
  const c = p.clients as unknown as { name: string; email: string | null; phone: string | null } | null;
  const eventId = await createEvent({
    title: `${p.package} · ${c?.name ?? ""}`, start: new Date(p.shoot_at), minutes: p.duration_min ?? shootMinutes(p.package, (p.sqft ?? 0) > 4000), location: p.address,
    description: [c?.name, c?.email, c?.phone, p.access_notes ? `Notes: ${p.access_notes}` : ""].filter(Boolean).join("\n"),
  });
  if (!eventId) return { ok: false, message: lastCalendarError || "Google Calendar refused the event." };
  await db.from("projects").update({ calendar_event_id: eventId }).eq("id", id);
  revalidatePath("/admin");
  return { ok: true, message: "Added to your calendar in red, with a reminder 1 hour before." };
}

/** Drew re-delivered after a change request: the project leaves Revision and the client gets an email. */
export async function revisionDelivered(id: string, _: unknown, __?: FormData) {
  await requireAdmin();
  if (demoMode) return { ok: true, message: "Revision delivered (preview mode, nothing stored)." };
  const db = supabaseAdmin();
  const { data: p, error } = await db.from("projects").update({ delivered_at: new Date().toISOString(), status: "delivered" }).eq("id", id).select("address, clients(name, email)").single();
  if (error || !p) return { ok: false, message: "Couldn't save. Try again." };
  const c = p.clients as unknown as { name: string; email: string | null } | null;
  if (c?.email) await sendEmail(c.email, `Your revision is ready: ${p.address}`,
    `<p>Hi ${esc(c.name.split(" ")[0])},</p><p>Your changes for <b>${esc(p.address)}</b> are done.</p><p><a href="${env.siteUrl}/portal/projects/${id}">See the updated files</a></p><p>Avora Media</p>`);
  revalidatePath("/admin");
  return { ok: true, message: c?.email ? "Marked done. Client emailed." : "Marked done." };
}

/** One-tap cancel: marks the shoot cancelled and removes it from Drew's Google Calendar. No email is sent. */
export async function cancelShoot(id: string, _: unknown, __?: FormData) {
  await requireAdmin();
  if (demoMode) return { ok: true, message: "Cancelled (preview mode, nothing stored)." };
  const db = supabaseAdmin();
  const { data: p } = await db.from("projects").select("calendar_event_id").eq("id", id).single();
  const { error } = await db.from("projects").update({ status: "cancelled", calendar_event_id: null }).eq("id", id);
  if (error) return { ok: false, message: "Couldn't cancel. Try again." };
  if (p?.calendar_event_id) await deleteEvent(p.calendar_event_id);
  revalidatePath("/admin");
  return { ok: true, message: "Cancelled and removed from your calendar." };
}

/** Puts a client on a monthly plan (reels per month), changes it, or ends it (empty). */
export async function updatePlan(id: string, _: unknown, form: FormData) {
  await requireAdmin();
  const raw = String(form.get("reels") ?? "").trim();
  const reels = raw ? Number(raw) : null;
  if (reels !== null && (!Number.isInteger(reels) || reels < 1 || reels > 60)) return { ok: false, message: "Reels per month should be a number like 4." };
  const since = String(form.get("since") ?? "").trim() || null;
  if (demoMode) return { ok: true, message: reels ? `On a ${reels}-reel monthly plan (preview mode, nothing stored).` : "Plan ended (preview mode, nothing stored)." };
  const { error } = await supabaseAdmin().from("clients").update({ monthly_reels: reels, plan_since: reels ? since ?? new Date().toISOString().slice(0, 10) : null }).eq("id", id);
  if (error) return { ok: false, message: /monthly_reels|plan_since/.test(error.message) ? "Run the monthly-plan SQL in Supabase first (I sent it in the chat)." : "Couldn't save. Try again." };
  revalidatePath("/admin");
  return { ok: true, message: reels ? `Saved: ${reels} reels a month. Their portal shows the plan now.` : "Plan ended." };
}

/** Opens this month's Monthly content project for a client on a plan: one project holds all the month's reels. */
async function openMonth(db: ReturnType<typeof supabaseAdmin>, clientId: string) {
  const now = new Date();
  const { data: c } = await db.from("clients").select("name, monthly_reels").eq("id", clientId).single();
  if (!c) return { ok: false, message: "Client not found." };
  const month = monthStart(now);
  const { data: existing } = await db.from("projects").select("id").eq("client_id", clientId).eq("kind", "monthly").eq("plan_month", month).maybeSingle();
  if (existing) return { ok: true, message: "This month is already started.", id: existing.id as string };
  const total = c.monthly_reels ?? 4;
  const title = monthTitle(now);
  const folderId = await createDeliveryFolder(c.name, title.replace(" · Monthly content", " · Monthly"), Array.from({ length: total }, (_, i) => `Reel ${i + 1}`));
  const { data, error } = await db.from("projects").insert({
    client_id: clientId, kind: "monthly", plan_month: month, reels_total: total, reels_done: 0,
    address: title, package: "Monthly content", status: "scheduled", drive_folder_id: folderId,
  }).select("id").single();
  if (error) return { ok: false, message: /kind|plan_month|reels_/.test(error.message) ? "Run the monthly-projects SQL in Supabase first (I sent it in the chat)." : "Couldn't start the month. Try again." };
  return { ok: true, message: `Started ${title}${folderId ? " with Reel folders in Drive" : ""}.`, id: data.id as string };
}

export async function startMonth(clientId: string, _: unknown, __?: FormData) {
  await requireAdmin();
  if (demoMode) return { ok: true, message: "Started this month (preview mode, nothing stored)." };
  const r = await openMonth(supabaseAdmin(), clientId);
  revalidatePath("/admin");
  return r;
}

/** Which reel we're on: Drew taps + / − (0 to total). Reaching the last one marks the month delivered. */
export async function setReels(id: string, done: number) {
  await requireAdmin();
  if (demoMode) return { ok: true, message: `Reel ${done} saved (preview mode, nothing stored).` };
  const db = supabaseAdmin();
  const { data: p } = await db.from("projects").select("reels_total, status").eq("id", id).single();
  const total = p?.reels_total ?? 0;
  const n = Math.max(0, Math.min(total, Math.round(done)));
  const status = n >= total && total > 0 ? "delivered" : n > 0 ? "editing" : p?.status ?? "scheduled";
  const { error } = await db.from("projects").update({ reels_done: n, status, ...(status === "delivered" && p?.status !== "delivered" ? { delivered_at: new Date().toISOString() } : {}) }).eq("id", id);
  if (error) return { ok: false, message: "Couldn't save. Try again." };
  revalidatePath("/admin"); revalidatePath("/portal");
  return { ok: true, message: n >= total ? `All ${total} reels done ✓` : `On reel ${n + 1} of ${total}.` };
}

/** Deletes a project (and its change requests). Its calendar event goes too; the Drive folder is left alone. */
export async function deleteProject(id: string, _: unknown, __?: FormData) {
  await requireAdmin();
  if (demoMode) return { ok: true, message: "Deleted (preview mode, nothing stored)." };
  const db = supabaseAdmin();
  const { data: p } = await db.from("projects").select("calendar_event_id").eq("id", id).single();
  const { error } = await db.from("projects").delete().eq("id", id);
  if (error) return { ok: false, message: "Couldn't delete. Try again." };
  if (p?.calendar_event_id) await deleteEvent(p.calendar_event_id);
  revalidatePath("/admin");
  return { ok: true, message: "Deleted. The Drive folder is still there if you need the files." };
}

// ---------- Pricing: discount codes and client rates ----------
const SQL_HINT = "Run the pricing SQL in Supabase first (I sent it in the chat).";

/** Creates a discount code: a percent or a dollar amount off, with an optional last day and use limit. */
export async function createCode(_: unknown, form: FormData) {
  await requireAdmin();
  const code = normCode(String(form.get("code") ?? ""));
  const kind = String(form.get("kind") ?? "percent");
  const value = Number(String(form.get("value") ?? "").replace(/[^\d]/g, ""));
  const expires = String(form.get("expires") ?? "").trim() || null;
  const maxRaw = String(form.get("max") ?? "").trim();
  const max = maxRaw ? Number(maxRaw) : null;
  if (!/^[A-Z0-9_-]{2,30}$/.test(code)) return { ok: false, message: "Codes are 2-30 letters or numbers, like SPRING25." };
  if (!value || (kind === "percent" && value > 100)) return { ok: false, message: kind === "percent" ? "Percent off should be 1 to 100." : "Add the dollars off." };
  if (max !== null && (!Number.isInteger(max) || max < 1)) return { ok: false, message: "Max uses should be a number like 10, or blank." };
  if (demoMode) return { ok: true, message: `${code} created (preview mode, nothing stored).` };
  const { error } = await supabaseAdmin().from("discount_codes").insert({
    code, percent_off: kind === "percent" ? value : null, amount_off: kind === "amount" ? value : null, expires_on: expires, max_uses: max,
  });
  if (error) return { ok: false, message: /duplicate|unique/.test(error.message) ? `${code} already exists.` : /discount_codes/.test(error.message) ? SQL_HINT : "Couldn't save. Try again." };
  revalidatePath("/admin");
  return { ok: true, message: `${code} is live.` };
}

export async function setCodeActive(code: string, active: boolean) {
  await requireAdmin();
  if (demoMode) return;
  await supabaseAdmin().from("discount_codes").update({ active }).eq("code", code);
  revalidatePath("/admin");
}

export async function deleteCode(code: string) {
  await requireAdmin();
  if (demoMode) return;
  await supabaseAdmin().from("discount_codes").delete().eq("code", code);
  revalidatePath("/admin");
}

/** A client's own prices (blank = standard price) and the last day they apply (blank = no end). */
export async function updatePrices(id: string, _: unknown, form: FormData) {
  await requireAdmin();
  const prices: Record<string, number> = {};
  for (const name of bookableNames) {
    const raw = String(form.get(`p:${name}`) ?? "").replace(/[^\d]/g, "");
    if (raw) prices[name] = Number(raw);
  }
  const until = String(form.get("until") ?? "").trim() || null;
  if (demoMode) return { ok: true, message: "Saved (preview mode, nothing stored)." };
  const { error } = await supabaseAdmin().from("clients").update({ custom_prices: prices, prices_until: Object.keys(prices).length ? until : null }).eq("id", id);
  if (error) return { ok: false, message: /custom_prices|prices_until/.test(error.message) ? SQL_HINT : "Couldn't save. Try again." };
  revalidatePath("/admin");
  const n = Object.keys(prices).length;
  return { ok: true, message: n ? `Saved ${n} custom ${n === 1 ? "price" : "prices"}. They see them when signed in.` : "Back to standard prices." };
}
