"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { safeNext } from "@/lib/paid";
import { revalidatePath } from "next/cache";
import { esc, sendEmail } from "@/lib/email";
import { clock } from "@/components/portal/clock";
import { demoMode, env } from "@/lib/config";
import { supabaseAdmin, supabaseUser } from "@/lib/supabase/server";
import { getViewer, myProject } from "@/lib/data";

const SIGNIN_HICCUP = "Sign-in is having a quick hiccup on our end. Give it a minute and try again.";
/** True when Supabase itself is down or unreachable (5xx or network), not a problem with what the visitor typed. */
const serverDown = (error: { status?: number; name?: string } | null) => !!error && ((error.status ?? 0) >= 500 || error.status === 0 || /Retryable|Fetch/.test(error.name ?? ""));

export async function sendLoginLink(_: unknown, form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, message: "Enter a valid email address." };
  if (demoMode) redirect("/portal");
  const sb = await supabaseUser();
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: `${env.siteUrl}/auth/callback`, shouldCreateUser: true } })
    .catch(() => ({ error: { status: 0, name: "FetchError", code: undefined } as { status: number; name: string; code?: string } }));
  if (serverDown(error)) return { ok: false, email, message: SIGNIN_HICCUP };
  if (error?.code === "over_email_send_rate_limit") return { ok: false, email, message: "A link was sent a moment ago. Use the newest email, or wait a minute and try again." };
  if (error) return { ok: false, message: "We couldn't send the link. Try again in a minute." };
  // A direct project link (e.g. from Drew's email): after signing in, land on that project instead of the list.
  const next = safeNext(String(form.get("next") ?? ""));
  if (next) (await cookies()).set("avora_next", next, { path: "/", httpOnly: true, sameSite: "lax", secure: true, maxAge: 3600 });
  return { ok: true, email, message: `Check ${email} for your sign-in link.` };
}

// Admin-only password sign-in. Clients keep using email links.
export async function adminPasswordLogin(_: unknown, form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (demoMode) redirect("/admin");
  if (!env.adminEmails.includes(email) || !password) return { ok: false, message: "That email and password don't match." };
  const { error } = await (await supabaseUser()).auth.signInWithPassword({ email, password })
    .catch(() => ({ error: { status: 0, name: "FetchError" } as { status: number; name: string } }));
  if (serverDown(error)) return { ok: false, message: SIGNIN_HICCUP };
  if (error) return { ok: false, message: "That email and password don't match. No password yet? Sign in with an email link, then set one in Admin." };
  redirect("/admin");
}

export async function setAdminPassword(_: unknown, form: FormData) {
  const v = await getViewer();
  if (!v?.isAdmin) return { ok: false, message: "Not allowed." };
  const password = String(form.get("password") ?? "");
  if (password.length < 10) return { ok: false, message: "Use at least 10 characters." };
  if (password !== String(form.get("confirm") ?? "")) return { ok: false, message: "The two passwords don't match." };
  if (demoMode) return { ok: true, message: "Saved (preview mode, nothing stored)." };
  const { error } = await (await supabaseUser()).auth.updateUser({ password });
  if (error) return { ok: false, message: error.message };
  return { ok: true, message: "Password saved. Next time, use Admin sign-in on the login page." };
}

export async function signOut() {
  if (!demoMode) await (await supabaseUser()).auth.signOut();
  redirect("/portal/login");
}

export async function requestRevision(projectId: string, _: unknown, form: FormData) {
  const body = String(form.get("body") ?? "").trim();
  if (body.length < 3) return { ok: false, message: "Tell us what you'd like changed." };
  if (demoMode) return { ok: true, message: "Revision request sent (demo)." };
  const p = await myProject(projectId);
  if (!p) return { ok: false, message: "Project not found." };
  const sb = await supabaseUser();
  const { error } = await sb.from("revision_requests").insert({ project_id: p.id, body });
  if (error) return { ok: false, message: "Couldn't send. Try again." };
  await sendEmail(env.notifyEmail, `Change request: ${p.address}`, `<p>${esc(body).replace(/\n/g, "<br>")}</p><p><a href="${env.siteUrl}/portal/projects/${p.id}">Open the project</a></p>`);
  revalidatePath(`/portal/projects/${p.id}`);
  return { ok: true, message: "Sent. Drew will follow up shortly." };
}

/** A note left while watching a film, pinned to a moment in it. */
export async function addTimedNote(projectId: string, fileId: string, fileName: string, atSeconds: number, body: string) {
  body = body.trim();
  if (body.length < 2) return { ok: false, message: "Write what you'd like changed." };
  if (!Number.isFinite(atSeconds) || atSeconds < 0) return { ok: false, message: "Couldn't read the video time." };
  if (demoMode) return { ok: true, message: "Note added (demo)." };
  const p = await myProject(projectId);
  if (!p) return { ok: false, message: "Project not found." };
  const at = Math.round(atSeconds * 10) / 10;
  const { error } = await (await supabaseUser()).from("revision_requests").insert({ project_id: p.id, body, file_id: fileId, file_name: fileName.slice(0, 300), at_seconds: at });
  if (error) return { ok: false, message: "Couldn't save. Try again." };
  await sendEmail(env.notifyEmail, `Change request at ${clock(at)}: ${p.address}`, `<p><b>${esc(fileName)}</b> at <b>${clock(at)}</b></p><p>${esc(body).replace(/\n/g, "<br>")}</p><p><a href="${env.siteUrl}/portal/projects/${p.id}">Open the project</a></p>`);
  revalidatePath(`/portal/projects/${p.id}`);
  return { ok: true, message: "Note added." };
}

/** Script for one reel of a monthly project. Drew writes it; the client approves it or asks for changes. */
export async function saveScript(projectId: string, reelNo: number, title: string, body: string) {
  const v = await getViewer();
  if (!v?.isAdmin) return { ok: false, message: "Not allowed." };
  if (demoMode) return { ok: true, message: "Script saved (demo)." };
  const { error } = await supabaseAdmin().from("reel_scripts").upsert(
    { project_id: projectId, reel_no: reelNo, title: title.trim() || null, body, approved_at: null, client_note: null, updated_at: new Date().toISOString() },
    { onConflict: "project_id,reel_no" });
  if (error) return { ok: false, message: /reel_scripts/.test(error.message) ? "Run the scripts SQL in Supabase first (I sent it in the chat)." : "Couldn't save. Try again." };
  revalidatePath(`/portal/projects/${projectId}`);
  return { ok: true, message: "Script saved. The client can read it now." };
}

export async function reviewScript(projectId: string, reelNo: number, approve: boolean, note: string) {
  note = note.trim();
  if (!approve && note.length < 2) return { ok: false, message: "Write what you'd like changed." };
  if (demoMode) return { ok: true, message: approve ? "Approved (demo)." : "Sent (demo)." };
  const p = await myProject(projectId);
  if (!p) return { ok: false, message: "Project not found." };
  const { error } = await supabaseAdmin().from("reel_scripts").update({ approved_at: approve ? new Date().toISOString() : null, client_note: approve ? null : note }).eq("project_id", p.id).eq("reel_no", reelNo);
  if (error) return { ok: false, message: "Couldn't save. Try again." };
  await sendEmail(env.notifyEmail, approve ? `Script approved: Reel ${reelNo} · ${p.address}` : `Script changes: Reel ${reelNo} · ${p.address}`,
    `<p>${approve ? "Approved ✓" : esc(note).replace(/\n/g, "<br>")}</p><p><a href="${env.siteUrl}/portal/projects/${p.id}#scripts">Open the scripts</a></p>`);
  revalidatePath(`/portal/projects/${p.id}`);
  return { ok: true, message: approve ? "Approved. Thanks!" : "Sent to Drew." };
}
