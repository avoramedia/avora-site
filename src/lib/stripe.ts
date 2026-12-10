// Stripe Checkout for unlocking delivered work. Plain fetch (no SDK) so it runs on Cloudflare Workers.
// Flow: client taps Pay -> /api/pay/<project> makes a Checkout Session for the project's amount -> Stripe.
// Stripe calls /api/stripe/webhook when the money is in, which marks the project paid (unlocked). The return
// page also asks Stripe about the session, so a card payment unlocks the moment they land back on the portal.

const API = "https://api.stripe.com/v1";

export type CheckoutSession = {
  id: string; url: string | null; payment_status: "paid" | "unpaid" | "no_payment_required";
  client_reference_id: string | null; payment_intent?: string | null; invoice?: string | null; metadata: Record<string, string> | null; amount_total: number | null;
};

async function call<T>(key: string, path: string, body?: URLSearchParams): Promise<T> {
  const r = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${key}`, ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}) },
    body,
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Stripe ${path} ${r.status}: ${(j as { error?: { message?: string } }).error?.message ?? ""}`);
  return j as T;
}

export function createCheckout(key: string, o: { projectId: string; name: string; cents: number; email?: string | null; successUrl: string; cancelUrl: string }) {
  const b = new URLSearchParams({
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(o.cents),
    "line_items[0][price_data][product_data][name]": o.name.slice(0, 250),
    client_reference_id: o.projectId,
    "metadata[project_id]": o.projectId,
    "payment_intent_data[metadata][project_id]": o.projectId,
    // A real paid invoice in Stripe (Invoices list + PDF) for the client's records. Stripe charges 0.4%, max $2.
    "invoice_creation[enabled]": "true",
    "invoice_creation[invoice_data][description]": o.name.slice(0, 500),
    success_url: o.successUrl,
    cancel_url: o.cancelUrl,
  });
  if (o.email) b.set("customer_email", o.email);
  return call<CheckoutSession>(key, "/checkout/sessions", b);
}

/** The paid invoice's page (needs read access to Invoices). Null if unavailable. */
export async function invoiceUrl(key: string, invoiceId: string): Promise<string | null> {
  try { return (await call<{ hosted_invoice_url?: string | null }>(key, `/invoices/${encodeURIComponent(invoiceId)}`)).hosted_invoice_url ?? null; }
  catch { return null; }
}

/** The card/bank receipt link for a payment (needs read access to PaymentIntents and Charges). Null if unavailable. */
export async function receiptUrl(key: string, paymentIntentId: string): Promise<string | null> {
  try {
    const pi = await call<{ latest_charge: { receipt_url?: string | null } | string | null }>(key, `/payment_intents/${encodeURIComponent(paymentIntentId)}?expand[]=latest_charge`);
    return typeof pi.latest_charge === "object" ? pi.latest_charge?.receipt_url ?? null : null;
  } catch { return null; }
}

/** True when this project has a finished checkout whose bank (ACH) payment is still clearing. */
export async function hasPendingPayment(key: string, projectId: string): Promise<boolean> {
  try {
    // Only a payment Stripe still lists as "processing" counts: a cancelled or failed one lets the client pay again.
    const list = await call<{ data: (Omit<CheckoutSession, "payment_intent"> & { payment_intent: { status?: string } | string | null })[] }>(
      key, "/checkout/sessions?status=complete&limit=100&expand[]=data.payment_intent");
    return list.data.some((s) => (s.metadata?.project_id ?? s.client_reference_id) === projectId && s.payment_status === "unpaid"
      && typeof s.payment_intent === "object" && s.payment_intent?.status === "processing");
  } catch { return false; }
}

export const getCheckout = (key: string, id: string) => call<CheckoutSession>(key, `/checkout/sessions/${encodeURIComponent(id)}`);

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Checks a webhook's Stripe-Signature header (HMAC-SHA256 of "<t>.<body>"), allowing 5 minutes of clock drift. */
export async function verifyStripeSignature(secret: string, body: string, header: string | null, now = Date.now()): Promise<boolean> {
  if (!secret || !header) return false;
  const parts = header.split(",").map((p) => p.split("=") as [string, string]);
  const t = parts.find(([k]) => k === "t")?.[1];
  const sigs = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || !sigs.length || Math.abs(now / 1000 - Number(t)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const want = hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${body}`)));
  return sigs.some((s) => {
    if (s.length !== want.length) return false;
    let d = 0;
    for (let i = 0; i < s.length; i++) d |= s.charCodeAt(i) ^ want.charCodeAt(i);
    return d === 0;
  });
}
