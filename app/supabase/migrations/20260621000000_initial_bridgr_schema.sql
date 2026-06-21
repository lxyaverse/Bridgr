create extension if not exists pgcrypto;

do $$
begin
  create type public.user_role as enum ('client', 'freelancer');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.freelancer_availability as enum ('available', 'unavailable');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.project_status as enum ('draft', 'open', 'matched', 'closed');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null,
  full_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (user_id, role, full_name)
  values (
    new.id,
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'client'::public.user_role),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email, 'Unknown User')
  )
  on conflict (user_id) do update
    set role = excluded.role,
        full_name = excluded.full_name,
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create table if not exists public.freelancer_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null,
  skill_tags text[] not null default '{}'::text[],
  portfolio_links text[] not null default '{}'::text[],
  availability public.freelancer_availability not null default 'available',
  expected_rate_min numeric(12,2) not null default 0,
  expected_rate_max numeric(12,2) not null default 0,
  bio text not null default '',
  github_stats jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_briefs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null,
  required_skills text[] not null default '{}'::text[],
  budget_min numeric(12,2) not null,
  budget_max numeric(12,2) not null,
  timeline text not null,
  status public.project_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_briefs_budget_check check (budget_min <= budget_max)
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  brief_id uuid not null references public.project_briefs(id) on delete cascade,
  freelancer_id uuid not null references public.freelancer_profiles(id) on delete cascade,
  score numeric(6,3) not null,
  score_breakdown jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (brief_id, freelancer_id)
);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_profiles_updated_at on public.profiles;
create trigger touch_profiles_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

drop trigger if exists touch_freelancer_profiles_updated_at on public.freelancer_profiles;
create trigger touch_freelancer_profiles_updated_at
before update on public.freelancer_profiles
for each row execute function public.touch_updated_at();

drop trigger if exists touch_project_briefs_updated_at on public.project_briefs;
create trigger touch_project_briefs_updated_at
before update on public.project_briefs
for each row execute function public.touch_updated_at();

alter table public.profiles enable row level security;
alter table public.freelancer_profiles enable row level security;
alter table public.project_briefs enable row level security;
alter table public.matches enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
on public.profiles
for select
using (auth.uid() = user_id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
on public.profiles
for insert
with check (auth.uid() = user_id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "freelancers_select_own" on public.freelancer_profiles;
create policy "freelancers_select_own"
on public.freelancer_profiles
for select
using (auth.uid() = user_id);

drop policy if exists "freelancers_insert_own" on public.freelancer_profiles;
create policy "freelancers_insert_own"
on public.freelancer_profiles
for insert
with check (auth.uid() = user_id);

drop policy if exists "freelancers_update_own" on public.freelancer_profiles;
create policy "freelancers_update_own"
on public.freelancer_profiles
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "briefs_select_own" on public.project_briefs;
create policy "briefs_select_own"
on public.project_briefs
for select
using (auth.uid() = user_id);

drop policy if exists "briefs_insert_own" on public.project_briefs;
create policy "briefs_insert_own"
on public.project_briefs
for insert
with check (auth.uid() = user_id);

drop policy if exists "briefs_update_own" on public.project_briefs;
create policy "briefs_update_own"
on public.project_briefs
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "matches_select_if_owner" on public.matches;
create policy "matches_select_if_owner"
on public.matches
for select
using (
  exists (
    select 1
    from public.project_briefs brief
    where brief.id = matches.brief_id and brief.user_id = auth.uid()
  )
  or exists (
    select 1
    from public.freelancer_profiles freelancer
    where freelancer.id = matches.freelancer_id and freelancer.user_id = auth.uid()
  )
);
