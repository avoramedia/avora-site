"use server";
import { redirect } from "next/navigation";
import { demoMode, env } from "@/lib/config";
import { supabaseUser } from "@/lib/supabase/server";
import { myProject } from "@/lib/data";

export async function sendLoginLink(_: unknown, form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, message: "Enter a valid email address." };
  if (demoMode) redirect("/portal");
  const sb = await supabaseUser();
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: `${env.siteUrl}/auth/callback`, shouldCreateUser: true } });
  if (error?.code === "over_email_send_rate_limit") return { ok: false, message: "A link was sent a moment ago. Use the newest email, or wait a minute and try again." };
  if (error) return { ok: false, message: "We couldn't send the link. Try again in a minute." };
  return { ok: true, message: `Check ${email} for your sign-in link.` };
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
  return error ? { ok: false, message: "Couldn't send. Try again." } : { ok: true, message: "Sent. Drew will follow up shortly." };
}
