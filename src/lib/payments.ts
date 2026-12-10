import "server-only";
import { env } from "@/lib/config";
import { supabaseAdmin } from "@/lib/supabase/server";
import { esc, sendEmail } from "@/lib/email";
import { receiptUrl, type CheckoutSession } from "@/lib/stripe";

/**
 * Marks a project paid from a Stripe Checkout Session, once the money is actually in (card: right away;
 * bank/ACH: when it clears). Safe to call twice (webhook + return page). Returns true when the project is paid.
 */
export async function markPaidFromSession(s: CheckoutSession): Promise<boolean> {
  const projectId = s.metadata?.project_id ?? s.client_reference_id;
  if (!projectId || s.payment_status !== "paid") return false;
  const db = supabaseAdmin();
  const { data } = await db.from("projects").update({ paid_at: new Date().toISOString() })
    .eq("id", projectId).is("paid_at", null).select("address, invoice_url, clients(name)").maybeSingle();
  // Keep the Stripe receipt on the project so the client can always find it in their portal (taxes, records).
  if (data && !data.invoice_url && s.payment_intent && env.stripeKey) {
    const url = await receiptUrl(env.stripeKey, s.payment_intent);
    if (url) await db.from("projects").update({ invoice_url: url }).eq("id", projectId);
  }
  if (data && env.notifyEmail) {
    const c = data.clients as unknown as { name: string } | null;
    const amount = s.amount_total != null ? `$${(s.amount_total / 100).toFixed(2)}` : "";
    await sendEmail(env.notifyEmail, `Paid ${amount} via Stripe: ${data.address}`,
      `<p><b>${esc(c?.name ?? "A client")}</b> paid ${amount} for <b>${esc(data.address)}</b>. Their files unlocked automatically.</p><p>Record it in Wave when you get a chance.</p><p><a href="${env.siteUrl}/admin">Open Admin</a></p>`);
  }
  return true;
}
