"use server";
import { revalidatePath } from "next/cache";
import { demoMode, env } from "@/lib/config";
import { getViewer, type Status } from "@/lib/data";
import { supabaseAdmin } from "@/lib/supabase/server";
import { folderIdFrom, listFolder } from "@/lib/drive";
import { esc, sendEmail } from "@/lib/email";
import { fromEasternLocal, shootMinutes } from "@/lib/slots";
import { calendarEnabled, createEvent, deleteEvent, moveEvent } from "@/lib/calendar";
import { booking } from "@/content/site";

const STATUSES: Status[] = ["requested", "scheduled", "shot", "editing", "delivered", "cancelled"];

async function requireAdmin() {
  const v = await getViewer();
  if (!v?.isAdmin) throw new Error("Not allowed");
}

export async function updateProject(id: string, _: unknown, form: FormData) {
  await requireAdmin();
  if (demoMode) return { ok: true, message: "Saved (preview mode, nothing stored)." };
  const status = String(form.get("status")) as Status;
  if (!STATUSES.includes(status)) return { ok: false, message: "Bad status." };
  const shootLocal = String(form.get("shoot_at") ?? "");
  const folderRaw = String(form.get("drive") ?? "").trim();
  const folder = folderRaw ? folderIdFrom(folderRaw) : null;
  if (folderRaw && !folder) return { ok: false, message: "That doesn't look like a Drive folder link." };

  if (folder) {
    try { await listFolder(folder); } catch {
      return { ok: false, message: "Can't open that folder. Make sure it's inside the shared Avora Deliveries folder." };
    }
  }

  const db = supabaseAdmin();
  const { data: before } = await db.from("projects").select("status, address, package, sqft, shoot_at, calendar_event_id, clients(email, name)").eq("id", id).single();
  const patch: Record<string, unknown> = { status, drive_folder_id: folder };
  const shoot = shootLocal ? fromEasternLocal(shootLocal) : null;
  if (shoot) patch.shoot_at = shoot.toISOString();
  if (status === "delivered" && before?.status !== "delivered") patch.delivered_at = new Date().toISOString();
  const { error } = await db.from("projects").update(patch).eq("id", id);
  if (error) return { ok: false, message: "Save failed." };

  const client = (before?.clients as unknown as { email: string; name: string } | null) ?? null;
  let calendarFailed = false;
  // Keep Drew's Google Calendar in step with time changes and cancellations.
  if (before?.calendar_event_id) {
    if (status === "cancelled") await deleteEvent(before.calendar_event_id);
    else if (shoot && shoot.toISOString() !== new Date(before.shoot_at ?? 0).toISOString())
      await moveEvent(before.calendar_event_id, { title: `${before.package} · ${client?.name ?? ""}`, start: shoot, minutes: shootMinutes(before.package, (before.sqft ?? 0) > 4000), location: before.address });
  } else if (shoot && status !== "cancelled" && calendarEnabled()) {
    // Projects added by hand get a calendar event as soon as they have a shoot time.
    const eventId = await createEvent({ title: `${before?.package} · ${client?.name ?? ""}`, start: shoot, minutes: shootMinutes(before?.package ?? "", (before?.sqft ?? 0) > 4000), location: before?.address, description: client?.email });
    if (eventId) await db.from("projects").update({ calendar_event_id: eventId }).eq("id", id);
    else calendarFailed = true;
  }
  if (client && status === "delivered" && before?.status !== "delivered") {
    await sendEmail(client.email, `Your files are ready: ${before!.address}`,
      `<p>Hi ${esc(client.name.split(" ")[0])},</p><p>Your photos and films for <b>${esc(before!.address)}</b> are ready.</p><p><a href="${env.siteUrl}/portal/projects/${id}">View and download in your portal</a></p><p>Avora Media</p>`);
  }
  revalidatePath("/admin");
  if (calendarFailed) return { ok: false, message: "Saved, but Google Calendar refused the event. See the note at the top of Admin." };
  return { ok: true, message: status === "delivered" && before?.status !== "delivered" ? "Delivered. Client emailed." : "Saved." };
}

export async function addProject(_: unknown, form: FormData) {
  await requireAdmin();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const name = String(form.get("name") ?? "").trim();
  const address = String(form.get("address") ?? "").trim();
  const pkg = String(form.get("package") ?? "").trim() || "Custom";
  if (!email || !name || !address) return { ok: false, message: "Name, email and address are required." };
  if (demoMode) return { ok: true, message: "Added (preview mode, nothing stored)." };
  const db = supabaseAdmin();
  let { data: c } = await db.from("clients").select("id").eq("email", email).maybeSingle();
  if (!c) ({ data: c } = await db.from("clients").insert({ email, name }).select("id").single());
  if (!c) return { ok: false, message: "Couldn't create client." };
  const { error } = await db.from("projects").insert({ client_id: c.id, address, package: pkg, status: "scheduled" });
  if (error) return { ok: false, message: "Couldn't add project." };
  revalidatePath("/admin");
  return { ok: true, message: "Project added. The client can sign in with their email." };
}

/** Links old Drive folders to a client as delivered projects (no emails sent). */
export async function linkFolders(_: unknown, form: FormData) {
  await requireAdmin();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const name = String(form.get("name") ?? "").trim();
  const ids = form.getAll("folder").map(String).filter(Boolean);
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, message: "Add the client's name and email." };
  if (!ids.length) return { ok: false, message: "Nothing selected." };
  if (demoMode) return { ok: true, message: `Linked ${ids.length} (preview mode, nothing stored).` };
  const db = supabaseAdmin();
  let { data: c } = await db.from("clients").select("id").eq("email", email).maybeSingle();
  if (!c) ({ data: c } = await db.from("clients").insert({ email, name }).select("id").single());
  if (!c) return { ok: false, message: "Couldn't create the client." };
  const { data: already } = await db.from("projects").select("drive_folder_id").in("drive_folder_id", ids);
  const taken = new Set((already ?? []).map((r) => r.drive_folder_id));
  const now = new Date().toISOString();
  const rows = ids.filter((id) => !taken.has(id)).map((id) => ({
    client_id: c!.id, drive_folder_id: id, address: String(form.get(`address:${id}`) ?? "").trim() || "Past project",
    package: "Past project", status: "delivered" as const, delivered_at: now,
  }));
  if (rows.length) {
    const { error } = await db.from("projects").insert(rows);
    if (error) return { ok: false, message: "Couldn't link them. Try again." };
  }
  revalidatePath("/admin");
  return { ok: true, message: `Linked ${rows.length} ${rows.length === 1 ? "project" : "projects"} to ${name}. They'll see ${rows.length === 1 ? "it" : "them"} next time they sign in.` };
}
