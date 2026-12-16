import "server-only";
import { demoMode, env } from "@/lib/config";
import { supabaseAdmin, supabaseUser } from "@/lib/supabase/server";
import { getFile, listFolder, type DriveFile } from "@/lib/drive";
import { booking, listings } from "@/content/site";
import { calendarEvents } from "@/lib/calendar";
import { geocode } from "@/lib/geo";
import { shootMinutes, type Appt } from "@/lib/slots";
import { monthStart, monthTitle } from "@/lib/plan";
import type { Busy } from "@/lib/slots";
import { normCode, type DiscountCode } from "@/lib/pricing";
import { isLocked } from "@/lib/paid";

export type Status = "requested" | "scheduled" | "shot" | "editing" | "delivered" | "cancelled";
export type Client = { id: string; email: string | null; name: string; phone: string | null; brokerage: string | null; monthly_reels?: number | null; plan_since?: string | null; custom_prices?: Record<string, number> | null; prices_until?: string | null };
export type Project = {
  id: string; client_id: string; address: string; sqft: number | null; package: string; add_ons: string[];
  status: Status; shoot_at: string | null; access_notes: string | null; drive_folder_id: string | null;
  delivered_at: string | null; created_at: string; calendar_event_id?: string | null; clients?: Client; revision_requests?: { id: string; created_at?: string }[];
  kind?: "one_off" | "monthly"; plan_month?: string | null; reels_total?: number | null; reels_done?: number; price?: number | null; discount_code?: string | null;
  paid_at?: string | null; invoice_url?: string | null;
};
export type Viewer = { email: string; name: string; isAdmin: boolean; client: Client | null };

// ---------- Demo data (used only when Supabase is not configured) ----------
const demoClient: Client = { id: "demo-client", email: "agent@example.com", name: "Sample Agent", phone: null, brokerage: "Sample Realty", monthly_reels: 4, plan_since: "2026-10-01" };
const iso = (d: number, h = 10) => { const t = new Date(); t.setDate(t.getDate() + d); t.setUTCHours(h + 5, 0, 0, 0); return t.toISOString(); };
const demoProjects: Project[] = [
  { id: "demo-1", client_id: "demo-client", address: listings[0].address, sqft: 2800, package: "Walkthrough + Agent + Drone", add_ons: [], status: "delivered", shoot_at: iso(-9), access_notes: null, drive_folder_id: null, delivered_at: iso(-6), created_at: iso(-14), paid_at: iso(-6) },
  { id: "demo-2", client_id: "demo-client", address: listings[1].address, sqft: 3400, package: "Walkthrough + Drone", add_ons: [], status: "editing", shoot_at: iso(-2), access_notes: null, drive_folder_id: null, delivered_at: null, created_at: iso(-7), paid_at: null, invoice_url: "https://example.com/invoice" },
  { id: "demo-m1", client_id: "demo-client", address: monthTitle(new Date()), sqft: null, package: "Monthly content", add_ons: [], status: "editing", shoot_at: null, access_notes: null, drive_folder_id: null, delivered_at: null, created_at: iso(-3), kind: "monthly", plan_month: monthStart(new Date()), reels_total: 4, reels_done: 1 },
  { id: "demo-3", client_id: "demo-client", address: "14 Harbor View Ct", sqft: 1900, package: "Signature Reel", add_ons: [], status: "scheduled", shoot_at: iso(3, 11), access_notes: "Lockbox on side door", drive_folder_id: null, delivered_at: null, created_at: iso(-1) },
];
const demoFiles: { folder: string; files: DriveFile[] }[] = [
  { folder: "Video", files: [
    { id: "v1", name: "217 Steed Ln - Listing Film 16x9.mp4", mimeType: "video/mp4", size: "812000000" },
    { id: "v2", name: "217 Steed Ln - Reel 9x16.mp4", mimeType: "video/mp4", size: "164000000" },
  ] },
  { folder: "Photos", files: Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, name: `217-Steed-Ln-${String(i + 1).padStart(2, "0")}.jpg`, mimeType: "image/jpeg", size: String(4_200_000 + i * 90_000) })) },
];

// ---------- Viewer ----------
export async function getViewer(): Promise<Viewer | null> {
  if (demoMode) return { email: demoClient.email!, name: demoClient.name, isAdmin: true, client: demoClient };
  const sb = await supabaseUser();
  const { data: { user } } = await sb.auth.getUser();
  if (!user?.email) return null;
  const { data: client } = await sb.from("clients").select("*").eq("user_id", user.id).maybeSingle();
  return { email: user.email, name: client?.name ?? user.email, isAdmin: env.adminEmails.includes(user.email.toLowerCase()), client: client ?? null };
}

// ---------- Client side ----------
export async function myProjects(): Promise<Project[]> {
  if (demoMode) return demoProjects.filter((p) => p.status !== "cancelled").map((p) => ({ ...p, revision_requests: p.id === "demo-1" ? [{ id: "r1", created_at: iso(-5) }] : [] }));
  const sb = await supabaseUser();
  // Cancelled shoots don't show in the client's portal.
  const { data } = await sb.from("projects").select("*, revision_requests(id, created_at)").neq("status", "cancelled").order("created_at", { ascending: false });
  return (data as Project[]) ?? [];
}

export async function myProject(id: string): Promise<Project | null> {
  if (demoMode) { const p = demoProjects.find((x) => x.id === id); return p ? { ...p, revision_requests: p.id === "demo-1" ? [{ id: "r1", created_at: iso(-5) }] : [] } : null; }
  const sb = await supabaseUser();
  const { data } = await sb.from("projects").select("*, revision_requests(id, created_at)").eq("id", id).maybeSingle();
  return (data as Project) ?? null;
}

export async function projectFiles(p: Project) {
  if (demoMode || !p.drive_folder_id) return demoMode && p.status === "delivered" ? demoFiles : [];
  return listFolder(p.drive_folder_id);
}

/** True if the Drive file sits in the project's folder or one of its direct subfolders. */
export async function fileBelongsTo(fileId: string, p: Project): Promise<DriveFile | null> {
  if (!p.drive_folder_id) return null;
  const f = await getFile(fileId);
  const parents = f.parents ?? [];
  if (parents.includes(p.drive_folder_id)) return f;
  for (const parent of parents) {
    const pf = await getFile(parent);
    if ((pf.parents ?? []).includes(p.drive_folder_id)) return f;
  }
  return null;
}

// ---------- Admin ----------
export type Revision = { id: string; body: string; created_at: string; file_id?: string | null; file_name?: string | null; at_seconds?: number | null };

/** Change requests on a project, newest first. Admins see any project's; clients only their own (row level security). */
export async function revisionsFor(projectId: string, asAdmin: boolean): Promise<Revision[]> {
  if (demoMode) return projectId === "demo-1" ? [{ id: "r1", body: "Swap the kitchen shot for the wider angle.", created_at: iso(-5), file_id: "v1", file_name: "217 Steed Ln - Listing Film 16x9.mp4", at_seconds: 42 }] : [];
  const db = asAdmin ? supabaseAdmin() : await supabaseUser();
  const { data } = await db.from("revision_requests").select("id, body, created_at, file_id, file_name, at_seconds").eq("project_id", projectId).order("created_at", { ascending: false });
  return (data as Revision[]) ?? [];
}

export type Script = { reel_no: number; title: string | null; body: string; approved_at: string | null; client_note: string | null; updated_at: string };

/** Scripts for a monthly project's reels. Callers check the viewer may see the project first. */
export async function scriptsFor(projectId: string): Promise<Script[]> {
  if (demoMode) return projectId === "demo-m1" ? [
    { reel_no: 1, title: "3 things buyers miss on a first tour", body: "HOOK: \"Most buyers miss these 3 things...\"\n\n1. Water stains on the ceiling\n2. The age of the HVAC\n3. Where the sun hits in the afternoon\n\nCTA: Follow for more first-time buyer tips.", approved_at: iso(-2), client_note: null, updated_at: iso(-3) },
    { reel_no: 2, title: "Market update: December", body: "HOOK: \"Rates just moved. Here's what it means for you.\"\n\n(Talking head, B-roll of listings)", approved_at: null, client_note: null, updated_at: iso(-1) },
  ] : [];
  const { data } = await supabaseAdmin().from("reel_scripts").select("reel_no, title, body, approved_at, client_note, updated_at").eq("project_id", projectId).order("reel_no");
  return (data as Script[]) ?? [];
}

export async function allProjects(): Promise<Project[]> {
  if (demoMode) {
    const jody: Client = { id: "demo-jody", email: null, name: "Jody Buck", phone: null, brokerage: null };
    const past = ["1161 Green Holly Dr", "127 Cresston Rd", "402 Linden Ave"].map((address, i): Project => ({ id: `demo-past-${i}`, client_id: jody.id, address, sqft: null, package: "Past project", add_ons: [], status: "delivered", shoot_at: null, access_notes: null, drive_folder_id: null, delivered_at: iso(-30 - i * 7), created_at: iso(-40), clients: jody, revision_requests: [] }));
    return [...demoProjects.map((p) => ({ ...p, clients: demoClient, revision_requests: p.id === "demo-1" ? [{ id: "r1", created_at: iso(-5) }] : [] })), ...past];
  }
  const { data } = await supabaseAdmin().from("projects").select("*, clients(*), revision_requests(id, created_at)").order("shoot_at", { ascending: true, nullsFirst: true });
  return (data as Project[]) ?? [];
}

/**
 * Everything already on Drew's days between from and to, with where it is: booked shoots (from the database)
 * plus his Google Calendar events. Booked shoots also live on the calendar, so those copies are skipped.
 */
export async function appointments(from: Date, to: Date): Promise<Appt[]> {
  const events = calendarEvents(from, to);
  const rows: { shoot_at: string; package: string; sqft: number | null; address: string; lat: number | null; lon: number | null; duration_min: number | null; calendar_event_id: string | null }[] = demoMode
    ? demoProjects.filter((p) => p.shoot_at).map((p) => ({ shoot_at: p.shoot_at!, package: p.package, sqft: p.sqft, address: p.address, lat: null, lon: null, duration_min: null, calendar_event_id: null }))
    : await (async () => {
        // If the database can't be read, fail loudly: showing every time as open could double-book Drew.
        const { data, error } = await supabaseAdmin().from("projects").select("shoot_at, package, sqft, address, lat, lon, duration_min, calendar_event_id")
          .gte("shoot_at", new Date(from.getTime() - 6 * 3600_000).toISOString()).lte("shoot_at", to.toISOString()).neq("status", "cancelled").not("shoot_at", "is", null);
        if (error) throw new Error(`appointments: ${error.message}`);
        return data ?? [];
      })();
  const ours = new Set(rows.map((r) => r.calendar_event_id).filter(Boolean));
  const shoots = await Promise.all(rows.map(async (r): Promise<Appt> => {
    const start = Date.parse(r.shoot_at);
    const minutes = r.duration_min ?? shootMinutes(r.package, (r.sqft ?? 0) > 4000);
    return { start, end: start + minutes * 60_000, at: r.lat != null && r.lon != null ? { lat: r.lat, lon: r.lon } : await geocode(r.address) };
  }));
  const cal = await Promise.all((await events).filter((e) => !ours.has(e.id)).map(async (e): Promise<Appt> => ({ start: e.start, end: e.end, at: await geocode(e.location) })));
  return [...shoots, ...cal];
}

/** Admin preview: one client and their projects, exactly as their portal lists them. */
export async function clientPortalForAdmin(clientId: string): Promise<{ client: Client; projects: Project[] } | null> {
  if (demoMode) {
    const all = await allProjects();
    const projects = all.filter((p) => p.client_id === clientId);
    return projects.length ? { client: projects[0].clients!, projects } : null;
  }
  const db = supabaseAdmin();
  const { data: client } = await db.from("clients").select("*").eq("id", clientId).maybeSingle();
  if (!client) return null;
  const { data } = await db.from("projects").select("*, revision_requests(id, created_at)").eq("client_id", clientId).neq("status", "cancelled").order("created_at", { ascending: false });
  return { client: client as Client, projects: (data as Project[]) ?? [] };
}

export type ClientRow = Client & { projects: Pick<Project, "id" | "package" | "created_at" | "status" | "kind" | "plan_month" | "reels_total" | "reels_done">[] };
/** Every client with how many projects they have, for the admin Clients list. */
export async function allClients(): Promise<ClientRow[]> {
  if (demoMode) return [{ ...demoClient, projects: demoProjects }, { id: "demo-jody", email: null, name: "Jody Buck", phone: null, brokerage: null, projects: ["x", "y", "z"].map((id) => ({ id, package: "Past project", created_at: iso(-40), status: "delivered" as Status })) }];
  const { data } = await supabaseAdmin().from("clients").select("*, projects(id, package, created_at, status, kind, plan_month, reels_total, reels_done)").order("name");
  return (data as ClientRow[]) ?? [];
}

/** Project the current viewer may access: their own, or any project for admins. */
export async function projectForViewer(id: string): Promise<Project | null> {
  return (await projectAccess(id))?.p ?? null;
}

/**
 * The project plus whether its files may be served to this viewer. Clients can't get the files of a project that
 * isn't marked paid yet (see src/lib/paid.ts); admins always can.
 */
export async function projectAccess(id: string): Promise<{ p: Project; viewer: Viewer; filesOk: boolean } | null> {
  const viewer = await getViewer();
  if (!viewer) return null;
  let p: Project | null;
  if (viewer.isAdmin && !demoMode) {
    const { data } = await supabaseAdmin().from("projects").select("*, revision_requests(id, created_at)").eq("id", id).maybeSingle();
    p = (data as Project) ?? null;
  } else p = await myProject(id);
  return p ? { p, viewer, filesOk: viewer.isAdmin || !isLocked(p) } : null;
}

// ---------- Discount codes ----------
const demoCodes: DiscountCode[] = [{ code: "WELCOME10", percent_off: 10, amount_off: null, expires_on: null, max_uses: null, uses: 0, active: true }];

export async function findCode(raw: string): Promise<DiscountCode | null> {
  const code = normCode(raw);
  if (!code) return null;
  if (demoMode) return demoCodes.find((c) => c.code === code) ?? null;
  const { data } = await supabaseAdmin().from("discount_codes").select("*").eq("code", code).maybeSingle();
  return (data as DiscountCode) ?? null;
}

export async function allCodes(): Promise<DiscountCode[] | null> {
  if (demoMode) return demoCodes;
  const { data, error } = await supabaseAdmin().from("discount_codes").select("*").order("created_at", { ascending: false });
  return error ? null : ((data as DiscountCode[]) ?? []); // null = the discount-codes SQL hasn't been run yet
}
