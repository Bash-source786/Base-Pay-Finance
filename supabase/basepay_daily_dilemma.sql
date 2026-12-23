-- Secure BasePay Daily Dilemma voting.
-- Shared votes are tied to a Supabase anonymous-auth user rather than a caller-chosen UUID.
-- If anonymous sign-ins are disabled, the browser-only choice still works and no shared vote is submitted.

alter table public.basepay_dilemma_votes enable row level security;
revoke all on table public.basepay_dilemma_votes from public, anon, authenticated;

drop policy if exists "voters can read their own dilemma votes" on public.basepay_dilemma_votes;
drop policy if exists "voters can insert their own dilemma votes" on public.basepay_dilemma_votes;
drop policy if exists "voters can update their own dilemma votes" on public.basepay_dilemma_votes;

create policy "voters can read their own dilemma votes"
on public.basepay_dilemma_votes for select to authenticated
using (voter_id = (select auth.uid()));

create policy "voters can insert their own dilemma votes"
on public.basepay_dilemma_votes for insert to authenticated
with check (voter_id = (select auth.uid()));

create policy "voters can update their own dilemma votes"
on public.basepay_dilemma_votes for update to authenticated
using (voter_id = (select auth.uid()))
with check (voter_id = (select auth.uid()));

grant select (dilemma_date, voter_id) on public.basepay_dilemma_votes to authenticated;
grant insert (dilemma_date, voter_id, choice) on public.basepay_dilemma_votes to authenticated;
grant update (choice, updated_at) on public.basepay_dilemma_votes to authenticated;

create or replace view public.basepay_dilemma_aggregates
with (security_invoker = false)
as
select
  dilemma_date,
  count(*) filter (where choice = 0)::bigint as save_votes,
  count(*) filter (where choice = 1)::bigint as other_votes
from public.basepay_dilemma_votes
group by dilemma_date;

revoke all on public.basepay_dilemma_aggregates from public;
grant select on public.basepay_dilemma_aggregates to anon, authenticated;

create or replace function public.basepay_dilemma_vote(
  p_dilemma_date date,
  p_choice smallint,
  p_voter_id uuid
)
returns json
language plpgsql
security invoker
set search_path = ''
as $$
declare
  result json;
  authenticated_voter uuid := (select auth.uid());
begin
  if authenticated_voter is null or p_voter_id is distinct from authenticated_voter then
    raise exception 'A verified guest session is required to vote' using errcode = '42501';
  end if;

  if p_dilemma_date < (now() at time zone 'utc')::date - 1
     or p_dilemma_date > (now() at time zone 'utc')::date
     or p_choice not in (0, 1) then
    raise exception 'Invalid dilemma vote';
  end if;

  insert into public.basepay_dilemma_votes(dilemma_date, voter_id, choice)
  values (p_dilemma_date, authenticated_voter, p_choice)
  on conflict (dilemma_date, voter_id)
  do update set choice = excluded.choice, updated_at = now();

  select json_build_object(
    'save_votes', coalesce(sum(save_votes), 0),
    'other_votes', coalesce(sum(other_votes), 0)
  ) into result
  from public.basepay_dilemma_aggregates
  where dilemma_date = p_dilemma_date;

  return result;
end;
$$;

create or replace function public.basepay_dilemma_results(p_dilemma_date date)
returns json
language sql
stable
security invoker
set search_path = ''
as $$
  select json_build_object(
    'save_votes', coalesce(sum(save_votes), 0),
    'other_votes', coalesce(sum(other_votes), 0)
  )
  from public.basepay_dilemma_aggregates
  where dilemma_date = p_dilemma_date;
$$;

revoke all on function public.basepay_dilemma_vote(date, smallint, uuid) from public, anon;
revoke all on function public.basepay_dilemma_results(date) from public;
grant execute on function public.basepay_dilemma_vote(date, smallint, uuid) to authenticated;
grant execute on function public.basepay_dilemma_results(date) to anon, authenticated;
