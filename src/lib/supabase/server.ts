import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env } from "@/lib/config";

/** Supabase client acting as the signed-in visitor (row level security applies). */
export async function supabaseUser() {
  const store = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnon, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* called from a Server Component */ }
      },
    },
  });
}

/** Service-role client for admin work and trusted server actions. Never expose to the browser. */
export function supabaseAdmin() {
  return createClient(env.supabaseUrl, env.supabaseService, { auth: { persistSession: false } });
}
