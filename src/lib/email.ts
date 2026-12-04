import { env } from "@/lib/config";

/** Sends an email through Resend if configured; otherwise does nothing. */
export async function sendEmail(to: string, subject: string, html: string) {
  if (!env.resendKey) return;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.resendKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: "Avora Media <bookings@avoramedia.co>", to, subject, html }),
  }).catch(() => {});
}

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
