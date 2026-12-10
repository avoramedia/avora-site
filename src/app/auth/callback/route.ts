import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseUser } from "@/lib/supabase/server";
import { safeNext } from "@/lib/paid";

// Sign-in links land here. The email template sends a token_hash, which works in any browser or mail app.
// A ?code= link (the older PKCE style) only works in the same browser that asked for it, so it is a fallback.
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = (params.get("type") ?? "email") as EmailOtpType;
  const code = params.get("code");
  const sb = await supabaseUser();

  let ok = false;
  if (tokenHash) ok = !(await sb.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  else if (code) ok = !(await sb.auth.exchangeCodeForSession(code)).error;

  const next = safeNext(req.cookies.get("avora_next")?.value);
  const res = NextResponse.redirect(new URL(ok ? next ?? "/portal" : "/portal/login?expired=1", req.url));
  if (ok && next) res.cookies.delete("avora_next");
  return res;
}
