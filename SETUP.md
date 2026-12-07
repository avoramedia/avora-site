# Avora site + client portal: setup

Runs in preview mode with sample data until the steps below are done. Everything here is free tier.

## 1. Supabase (client logins + database)
Done 2026-12-04: project "AVORA MEDIA" (tmtsggfqdyhwidpspetd), schema applied, auth URLs and Vercel keys set.
1. Create a free project at supabase.com.
2. SQL Editor → paste `supabase/schema.sql` → Run.
3. Authentication → URL Configuration: Site URL `https://www.avoramedia.co`, add redirect `https://www.avoramedia.co/auth/callback`.
4. Project Settings → API: copy URL, anon key, service_role key into the env vars.
5. Free projects pause after 7 idle days; real client traffic or a daily uptime ping keeps it awake.

## 2. Google Drive (file delivery)
1. Google Cloud console → new project → enable **Google Drive API**.
2. IAM → Service accounts → create one → Keys → add JSON key.
3. In Drive, create a folder **Avora Deliveries** and share it (Viewer) with the service account's email.
4. Put `client_email` and `private_key` from the JSON into `GOOGLE_SA_EMAIL` / `GOOGLE_SA_PRIVATE_KEY`.
5. For each listing: make a folder inside Avora Deliveries (subfolders Photos / Video / Social are shown as sections), paste its link in /admin, set Delivered.

## 3. Emails (optional, free)
Resend.com → verify avoramedia.co → API key into `RESEND_API_KEY`. Without it, bookings still save but no emails are sent (sign-in links still come from Supabase).

## 4. Hosting
Set the env vars from `.env.example` in the host's dashboard. ADMIN_EMAILS controls who can open /admin.

Cloudflare (free, since Dec 2026): the Worker **avora-redesign** builds this branch from GitHub (build `npm run build`, deploy `npx wrangler deploy`, which sets up OpenNext on its own) and serves it at avora-redesign.drew-14e.workers.dev. Put the env vars under Settings → Variables and secrets (the `NEXT_PUBLIC_*` ones also under Build → Variables, since they're baked in at build time), and set `NEXT_PUBLIC_SITE_URL` to the site's own URL. Without the Supabase vars it runs in demo mode. Add that URL + `/auth/callback` to Supabase Auth's redirect URLs.

## Editing content
All text, prices, packages, availability and portfolio videos live in `src/content/site.ts`.

## Tests
`npm test` runs unit tests (booking times incl. daylight saving, Drive link parsing, the price sheet) and browser tests on desktop and phone (every page loads with no errors or sideways scroll, every link works, booking end to end, gallery lightbox, admin save, file routes refuse unknown projects). Run `npm run build` first. Set CHROME_PATH if Playwright's own browser isn't installed.
