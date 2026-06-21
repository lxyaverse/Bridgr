-- LeetCode / Codeforces verification stats (public profile fetch, stored as jsonb)
alter table public.freelancer_profiles
  add column if not exists leetcode_stats jsonb,
  add column if not exists codeforces_stats jsonb;

-- Enable Supabase Realtime on matches (RLS still applies to subscribers)
do $$
begin
  alter publication supabase_realtime add table public.matches;
exception
  when duplicate_object then null;
end $$;
