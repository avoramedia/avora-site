// Where sign-in links and emails point. Production is avoramedia.co; a Vercel preview points at its own branch URL.
function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_ENV === "production") return "https://www.avoramedia.co";
  if (process.env.VERCEL_BRANCH_URL) return `https://${process.env.VERCEL_BRANCH_URL}`;
  return "http://localhost:3000";
}

export const env = {
  siteUrl: siteUrl(),
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseService: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  adminEmails: (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
  saEmail: (process.env.GOOGLE_SA_EMAIL ?? "").trim(),
  saKey: (process.env.GOOGLE_SA_PRIVATE_KEY ?? "").trim().replace(/^"|"$/g, "").replace(/\\n/g, "\n"),
  calendarId: (process.env.GOOGLE_CALENDAR_ID ?? "").trim(),
  resendKey: process.env.RESEND_API_KEY ?? "",
  notifyEmail: process.env.NOTIFY_EMAIL ?? "",
  stripeKey: (process.env.STRIPE_SECRET_KEY ?? "").trim(),
  stripeWebhookSecret: (process.env.STRIPE_WEBHOOK_SECRET ?? "").trim(),
};

// Demo mode: no Supabase configured. The portal shows sample data so the design can be reviewed.
export const demoMode = !env.supabaseUrl || !env.supabaseAnon;
export const stripeEnabled = Boolean(env.stripeKey);
export const driveEnabled = Boolean(env.saEmail && env.saKey);
