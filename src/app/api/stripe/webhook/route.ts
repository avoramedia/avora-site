import { env } from "@/lib/config";
import { markPaidFromSession } from "@/lib/payments";
import { verifyStripeSignature, type CheckoutSession } from "@/lib/stripe";

// Stripe tells us a checkout finished (card) or a bank payment cleared (ACH): unlock that project.
export async function POST(req: Request) {
  const body = await req.text();
  if (!(await verifyStripeSignature(env.stripeWebhookSecret, body, req.headers.get("stripe-signature")))) return new Response("Bad signature", { status: 400 });
  const event = JSON.parse(body) as { type: string; data: { object: CheckoutSession } };
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    await markPaidFromSession(event.data.object);
  }
  return new Response("ok");
}
