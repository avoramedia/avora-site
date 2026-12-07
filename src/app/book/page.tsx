import { connection } from "next/server";
import { bookingMenu } from "@/content/site";
import { BookingForm, type Me } from "./BookingForm";
import { getViewer } from "@/lib/data";
import { demoMode } from "@/lib/config";
import { clientRates } from "@/lib/pricing";

export const metadata = { title: "Book a shoot | Avora Media" };

export default async function Book({ searchParams }: { searchParams: Promise<{ package?: string; type?: string; as?: string }> }) {
  await connection();
  const { package: pre, type, as } = await searchParams;
  // Signed-in clients get their details filled in (admins book for other people, so theirs stay blank).
  const v = await getViewer().catch(() => null);
  const c = v?.client && (!v.isAdmin || (demoMode && as === "client")) ? v.client : null;
  const me: Me | null = c ? { name: c.name ?? "", email: c.email ?? v!.email, phone: c.phone ?? "", brokerage: c.brokerage ?? "" } : null;
  const byOption = bookingMenu.find((c) => c.options.some((o) => o.name.toLowerCase() === pre?.toLowerCase()));
  const initialType = byOption?.key ?? bookingMenu.find((c) => c.key === type)?.key ?? "";
  const initialOption = byOption?.options.find((o) => o.name.toLowerCase() === pre?.toLowerCase())?.name ?? "";
  return (
    <main className="mx-auto max-w-5xl px-5 pb-24 pt-28 md:px-8 md:pt-36">
      <p className="eyebrow">Book a shoot</p>
      <h1 className="display mt-4 text-5xl md:text-7xl">Book a <em>shoot.</em></h1>
      <p className="mt-4 max-w-xl text-mist">Pick what you need, tell us where, and choose a time. You&apos;ll get a confirmation right away and a link to your Avora client portal.</p>
      <BookingForm menu={bookingMenu} initialType={initialType} initialOption={initialOption} me={me} rates={clientRates(c || null)} />
    </main>
  );
}
