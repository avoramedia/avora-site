export const env = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseService: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  adminEmails: (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
  saEmail: process.env.GOOGLE_SA_EMAIL ?? "",
  saKey: (process.env.GOOGLE_SA_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
  calendarId: process.env.GOOGLE_CALENDAR_ID ?? "",
  resendKey: process.env.RESEND_API_KEY ?? "",
  notifyEmail: process.env.NOTIFY_EMAIL ?? "",
};

// Demo mode: no Supabase configured. The portal shows sample data so the design can be reviewed.
export const demoMode = !env.supabaseUrl || !env.supabaseAnon;
export const driveEnabled = Boolean(env.saEmail && env.saKey);
