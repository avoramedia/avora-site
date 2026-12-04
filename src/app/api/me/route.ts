import { connection } from "next/server";
import { getViewer } from "@/lib/data";
import { demoMode } from "@/lib/config";

// Tells the header who is signed in, without making every page dynamic.
export async function GET() {
  await connection();
  if (demoMode) return Response.json(null);
  const v = await getViewer().catch(() => null);
  return Response.json(v ? { name: v.name.includes("@") ? null : v.name, email: v.email, isAdmin: v.isAdmin } : null, { headers: { "cache-control": "private, no-store" } });
}
