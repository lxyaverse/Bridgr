-- Allow anyone to read freelancer profiles (public marketplace data).
-- Sensitive columns like user_id are still visible but this is intentional
-- for a marketplace: clients need to see freelancers and the matching engine
-- reads all profiles to compute scores.
drop policy if exists "freelancers_select_public" on public.freelancer_profiles;
create policy "freelancers_select_public"
on public.freelancer_profiles
for select
using (true);

-- Allow the match-brief edge function (runs as service role) to upsert matches.
-- Service role bypasses RLS by default, so this is belt-and-suspenders for
-- any future scenario where the function is called with a JWT.
drop policy if exists "matches_insert_service" on public.matches;
create policy "matches_insert_service"
on public.matches
for insert
with check (
  exists (
    select 1
    from public.project_briefs brief
    where brief.id = matches.brief_id and brief.user_id = auth.uid()
  )
);

drop policy if exists "matches_upsert_service" on public.matches;
create policy "matches_upsert_service"
on public.matches
for update
using (
  exists (
    select 1
    from public.project_briefs brief
    where brief.id = matches.brief_id and brief.user_id = auth.uid()
  )
);
