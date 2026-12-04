import { NextResponse, type NextRequest } from "next/server";
import { supabaseUser } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  if (code) await (await supabaseUser()).auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL("/portal", req.url));
}
