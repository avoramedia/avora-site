-- Avora client portal schema. Run once in the Supabase SQL editor.

create type project_status as enum ('requested', 'scheduled', 'shot', 'editing', 'delivered', 'cancelled');

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  email text not null unique,
  name text not null,
  phone text,
  brokerage text,
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  address text not null,
  sqft int,
  package text not null,
  add_ons text[] not null default '{}',
  status project_status not null default 'requested',
  shoot_at timestamptz,
  access_notes text,
  drive_folder_id text,           -- Google Drive folder holding this listing's finals
  calendar_event_id text,         -- matching event on Drew's Google Calendar
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.projects (client_id);
create index on public.projects (shoot_at);

create table public.revision_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
create index on public.revision_requests (project_id);

-- When a client signs in for the first time, link their auth user to the client row with the same email.
create or replace function public.link_client_on_signup() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.clients set user_id = new.id where lower(email) = lower(new.email) and user_id is null;
  return new;
end $$;
revoke execute on function public.link_client_on_signup() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.link_client_on_signup();

-- Row level security: clients only ever see their own rows. Admin work uses the service role key on the server.
alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.revision_requests enable row level security;

create policy "own client row" on public.clients for select using (user_id = (select auth.uid()));
create policy "own projects" on public.projects for select
  using (client_id in (select id from public.clients where user_id = (select auth.uid())));
create policy "own revisions read" on public.revision_requests for select
  using (project_id in (select p.id from public.projects p join public.clients c on c.id = p.client_id where c.user_id = (select auth.uid())));
create policy "own revisions write" on public.revision_requests for insert
  with check (project_id in (select p.id from public.projects p join public.clients c on c.id = p.client_id where c.user_id = (select auth.uid())));

-- Newer Supabase projects don't expose new tables to the API automatically. Grant only what the site uses; RLS above still limits rows.
grant select, insert, update, delete on public.clients, public.projects, public.revision_requests to service_role;
grant select on public.clients, public.projects, public.revision_requests to authenticated;
grant insert on public.revision_requests to authenticated;
revoke truncate, trigger, references on public.clients, public.projects, public.revision_requests from anon, authenticated;
grant usage on type public.project_status to authenticated, service_role;

-- When a client is added whose email already has a login, link them right away.
create or replace function public.link_user_on_client_insert() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  if new.user_id is null then
    select id into new.user_id from auth.users where lower(email) = lower(new.email) limit 1;
  end if;
  return new;
end $$;
revoke execute on function public.link_user_on_client_insert() from public, anon, authenticated;
create trigger link_user_on_client_insert before insert on public.clients
for each row execute function public.link_user_on_client_insert();

-- Notes left while watching a film: which file and where in it.
alter table public.revision_requests
  add column file_id text,
  add column file_name text,
  add column at_seconds numeric check (at_seconds is null or at_seconds >= 0);

-- Travel-aware booking: where each shoot is and how long it blocks the calendar.
alter table public.projects add column lat double precision, add column lon double precision, add column duration_min int;
create table public.geocodes (query text primary key, lat double precision, lon double precision, created_at timestamptz not null default now());
alter table public.geocodes enable row level security;
grant select, insert, update on public.geocodes to service_role;

-- Clients can exist without an email (added later from Admin). Changing the email re-links their login.
alter table public.clients alter column email drop not null;
create or replace function public.link_user_on_client_insert() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  if tg_op = 'UPDATE' and new.email is distinct from old.email then new.user_id := null; end if;
  if new.user_id is null and new.email is not null then
    select id into new.user_id from auth.users where lower(email) = lower(new.email) limit 1;
  end if;
  return new;
end $$;
drop trigger if exists link_user_on_client_insert on public.clients;
create trigger link_user_on_client_insert before insert or update of email on public.clients
for each row execute function public.link_user_on_client_insert();

-- Monthly plans: reels per month (null = not on a plan) and start date.
alter table public.clients
  add column monthly_reels int check (monthly_reels is null or monthly_reels > 0),
  add column plan_since date;

-- Monthly plans as projects: one Monthly content project per client per month holds all its reels.
alter table public.projects
  add column kind text not null default 'one_off' check (kind in ('one_off','monthly')),
  add column plan_month date,
  add column reels_total int check (reels_total is null or reels_total > 0),
  add column reels_done int not null default 0 check (reels_done >= 0);
create unique index projects_one_monthly_per_month on public.projects (client_id, plan_month) where kind = 'monthly';

-- Reel scripts for monthly projects (Drew writes, client approves). Server-side access only.
create table if not exists public.reel_scripts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  reel_no int not null check (reel_no > 0),
  title text,
  body text not null default '',
  approved_at timestamptz,
  client_note text,
  updated_at timestamptz not null default now(),
  unique (project_id, reel_no)
);
alter table public.reel_scripts enable row level security;
grant select, insert, update, delete on public.reel_scripts to service_role;
