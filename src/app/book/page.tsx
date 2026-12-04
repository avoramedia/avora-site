import { connection } from "next/server";
import { busySlots } from "@/lib/data";
import { buildDays } from "@/lib/slots";
import { booking, bookingMenu } from "@/content/site";
import { BookingForm } from "./BookingForm";

export const metadata = { title: "Book a shoot | Avora Media" };

export default async function Book({ searchParams }: { searchParams: Promise<{ package?: string; type?: string }> }) {
  await connection();
  const { package: pre, type } = await searchParams;
  const now = new Date();
  const days = buildDays(await busySlots(now, new Date(now.getTime() + (booking.daysAhead + 1) * 86400_000)), now);
  const byOption = bookingMenu.find((c) => c.options.some((o) => o.name.toLowerCase() === pre?.toLowerCase()));
  const initialType = byOption?.key ?? bookingMenu.find((c) => c.key === type)?.key ?? "";
  const initialOption = byOption?.options.find((o) => o.name.toLowerCase() === pre?.toLowerCase())?.name ?? "";
  return (
    <main className="mx-auto max-w-5xl px-5 pb-24 pt-28 md:px-8 md:pt-36">
      <p className="eyebrow">Book a shoot</p>
      <h1 className="display mt-4 text-5xl md:text-7xl">Book a <em>shoot.</em></h1>
      <p className="mt-4 max-w-xl text-mist">Pick what you need and an open time. You&apos;ll get a confirmation right away and a link to your Avora client portal.</p>
      <BookingForm menu={bookingMenu} days={days} initialType={initialType} initialOption={initialOption} sizes={booking.sizes} />
    </main>
  );
}
