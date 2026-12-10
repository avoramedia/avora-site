import { env, stripeEnabled } from "@/lib/config";
import { projectAccess } from "@/lib/data";
import { createCheckout, hasPendingPayment } from "@/lib/stripe";

// Client taps "Pay": send them to a Stripe checkout for this project's amount.
export async function GET(req: Request, { params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const back = new URL(`/portal/projects/${project}`, req.url);
  const access = await projectAccess(project);
  if (!access) return Response.redirect(new URL(`/portal/login?next=${encodeURIComponent(back.pathname)}`, req.url), 303);
  const { p, viewer } = access;
  if (!stripeEnabled || !p.price || p.paid_at !== null) return Response.redirect(back, 303);
  if (await hasPendingPayment(env.stripeKey, p.id)) return Response.redirect(back, 303); // never charge twice
  try {
    const s = await createCheckout(env.stripeKey, {
      projectId: p.id, name: `${p.address} · ${p.package}`, cents: Math.round(p.price * 100), email: viewer.isAdmin ? null : viewer.email,
      successUrl: `${env.siteUrl}/portal/projects/${p.id}?paid={CHECKOUT_SESSION_ID}`, cancelUrl: `${env.siteUrl}/portal/projects/${p.id}`,
    });
    return Response.redirect(s.url ?? back.toString(), 303);
  } catch {
    back.searchParams.set("payerror", "1");
    return Response.redirect(back, 303);
  }
}
