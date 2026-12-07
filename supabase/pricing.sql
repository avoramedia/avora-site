-- Discount codes + per-client (grandfathered) prices. Paste into Supabase > SQL Editor and Run. Safe to run twice.

-- A client's own prices: {"Walkthrough": 250, ...} in whole dollars, used until prices_until (blank = no end).
alter table public.clients add column if not exists custom_prices jsonb not null default '{}'::jsonb;
alter table public.clients add column if not exists prices_until date;

-- What each booking was quoted at, and the code used.
alter table public.projects add column if not exists price int;
alter table public.projects add column if not exists discount_code text;

create table if not exists public.discount_codes (
  code text primary key check (code = upper(code) and length(code) between 2 and 30),
  percent_off int check (percent_off between 1 and 100),
  amount_off int check (amount_off > 0),
  expires_on date,          -- last day it works (blank = never expires)
  max_uses int check (max_uses > 0),
  uses int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check ((percent_off is null) <> (amount_off is null))
);
alter table public.discount_codes enable row level security;  -- no policies: only the server (service role) reads it
grant all on public.discount_codes to service_role;

-- Counts one use, only if the code is still good. Returns true when it counted.
create or replace function public.use_discount_code(c text) returns boolean
language sql security definer set search_path = public as $$
  with u as (
    update discount_codes set uses = uses + 1
    where code = upper(c) and active
      and (expires_on is null or expires_on >= (now() at time zone 'America/New_York')::date)
      and (max_uses is null or uses < max_uses)
    returning 1
  ) select exists (select 1 from u);
$$;
revoke execute on function public.use_discount_code(text) from public, anon, authenticated;
grant execute on function public.use_discount_code(text) to service_role;
