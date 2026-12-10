-- Lock delivered files until the invoice is paid. Paste into Supabase > SQL Editor and Run. Safe to run twice.

-- paid_at: when Drew marked the project paid (blank = locked once delivered). invoice_url: the Wave invoice link.
alter table public.projects add column if not exists paid_at timestamptz;
alter table public.projects add column if not exists invoice_url text check (invoice_url is null or invoice_url ~ '^https://');

-- Everything already delivered stays unlocked, so no current client loses access.
-- (Only runs the first time: once any project has paid_at set, it does nothing.)
update public.projects set paid_at = coalesce(delivered_at, now())
where paid_at is null
  and (status = 'delivered' or delivered_at is not null or (kind = 'monthly' and reels_done > 0))
  and not exists (select 1 from public.projects where paid_at is not null);
