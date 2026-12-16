import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Keeps the Supabase session cookie fresh on portal and admin pages.
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  // If Supabase is slow or down, don't hold the page: the page itself shows sign-in or a clear message.
  await Promise.race([supabase.auth.getUser().catch(() => null), new Promise((ok) => setTimeout(ok, 4000))]);
  return response;
}

export const config = { matcher: ["/portal/:path*", "/admin/:path*", "/api/files/:path*", "/api/thumb/:path*", "/api/pay/:path*", "/auth/:path*"] };
