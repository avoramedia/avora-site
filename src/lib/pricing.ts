import { bookingMenu } from "@/content/site";

// Prices in whole dollars. Standard prices come from site.ts; a client can have their own (grandfathered) rates,
// and a discount code takes a percent or a dollar amount off whichever price applies.
export type Rates = Record<string, number>;
export type DiscountCode = { code: string; percent_off: number | null; amount_off: number | null; expires_on: string | null; max_uses: number | null; uses: number; active: boolean; created_at?: string };
export type CodeTerms = Pick<DiscountCode, "code" | "percent_off" | "amount_off">;

export const dollars = (s: string) => { const m = /\$([\d,]+)/.exec(s); return m ? Number(m[1].replace(/,/g, "")) : null; };
export const fmt = (n: number) => `$${n.toLocaleString("en-US")}`;
export const standardPrice = (pkg: string) => dollars(bookingMenu.flatMap((c) => c.options).find((o) => o.name === pkg)?.price ?? "");
export const easternToday = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(d);
export const normCode = (s: string) => s.trim().toUpperCase().replace(/\s+/g, "");

/** A client's own rates, while they last (prices_until is the last day they apply). */
export function clientRates(c: { custom_prices?: Rates | null; prices_until?: string | null } | null | undefined, today = easternToday()): Rates {
  if (!c?.custom_prices || (c.prices_until && c.prices_until < today)) return {};
  return Object.fromEntries(Object.entries(c.custom_prices).filter(([, v]) => typeof v === "number" && Number.isFinite(v) && v >= 0));
}

export const priceFor = (pkg: string, rates: Rates) => rates[pkg] ?? standardPrice(pkg);

/** Why a code can't be used right now, or null when it's good. */
export function codeProblem(c: DiscountCode | null, today = easternToday()): string | null {
  if (!c || !c.active) return "That code isn't valid.";
  if (c.expires_on && c.expires_on < today) return "That code has expired.";
  if (c.max_uses != null && c.uses >= c.max_uses) return "That code has been used up.";
  return null;
}

export function applyCode(price: number, c: CodeTerms | null) {
  if (!c) return price;
  if (c.percent_off) return Math.max(0, Math.round((price * (100 - c.percent_off)) / 100));
  if (c.amount_off) return Math.max(0, price - c.amount_off);
  return price;
}

export const codeLabel = (c: CodeTerms) => (c.percent_off ? `${c.percent_off}% off` : `${fmt(c.amount_off ?? 0)} off`);
