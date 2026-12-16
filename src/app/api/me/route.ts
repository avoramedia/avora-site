import { connection } from "next/server";
import { getViewer } from "@/lib/data";
import { demoMode } from "@/lib/config";

// Tells the header who is signed in, without making every page dynamic.
export async function GET() {
  await connection();
  if (demoMode) return Response.json(null);
  // Never keep the header waiting: if sign-in is slow or down, answer "signed out" after 3 seconds.
  const v = await Promise.race([getViewer().catch(() => null), new Promise<null>((ok) => setTimeout(() => ok(null), 3000))]);
  return Response.json(v ? { name: v.name.includes("@") ? null : v.name, email: v.email, isAdmin: v.isAdmin } : null, { headers: { "cache-control": "private, no-store" } });
}
