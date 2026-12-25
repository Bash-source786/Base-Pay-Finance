-- Allow a guest to clear today's visible vote during a full progress reset,
-- while retaining a per-day lock so the same guest cannot vote twice.

create table if not exists public.basepay_dilemma_vote_locks (
  dilemma_date date not null,
  voter_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (dilemma_date, voter_id)
);

alter table public.basepay_dilemma_vote_locks enable row level security;
revoke all on table public.basepay_dilemma_vote_locks from public, anon, authenticated;

drop policy if exists "voters can read their own dilemma vote locks" on public.basepay_dilemma_vote_locks;
create policy "voters can read their own dilemma vote locks"
on public.basepay_dilemma_vote_locks for select to authenticated
using (voter_id = (select auth.uid()));

drop policy if exists "voters can insert their current dilemma vote lock" on public.basepay_dilemma_vote_locks;
create policy "voters can insert their current dilemma vote lock"
on public.basepay_dilemma_vote_locks for insert to authenticated
with check (
  voter_id = (select auth.uid())
  and dilemma_date = (
    timezone('Europe/London', now())::date
    - case when extract(hour from timezone('Europe/London', now())) < 7 then 1 else 0 end
  )
);

grant select on public.basepay_dilemma_vote_locks to authenticated;
grant insert (dilemma_date, voter_id) on public.basepay_dilemma_vote_locks to authenticated;

drop policy if exists "voters can delete their own current dilemma vote" on public.basepay_dilemma_votes;
create policy "voters can delete their own current dilemma vote"
on public.basepay_dilemma_votes for delete to authenticated
using (
  voter_id = (select auth.uid())
  and dilemma_date = (
    timezone('Europe/London', now())::date
    - case when extract(hour from timezone('Europe/London', now())) < 7 then 1 else 0 end
  )
);
grant delete on public.basepay_dilemma_votes to authenticated;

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
  local_now timestamp;
  active_dilemma_date date;
begin
  if authenticated_voter is null or p_voter_id is distinct from authenticated_voter then
    raise exception 'A verified guest session is required to vote' using errcode = '42501';
  end if;

  local_now := timezone('Europe/London', now());
  active_dilemma_date := local_now::date
    - case when extract(hour from local_now) < 7 then 1 else 0 end;

  if p_dilemma_date is distinct from active_dilemma_date
     or p_choice is null
     or p_choice not in (0, 1) then
    raise exception 'Only the current UK Daily Dilemma can receive a vote';
  end if;

  if exists (
    select 1
    from public.basepay_dilemma_vote_locks
    where dilemma_date = p_dilemma_date
      and voter_id = authenticated_voter
  ) and not exists (
    select 1
    from public.basepay_dilemma_votes
    where dilemma_date = p_dilemma_date
      and voter_id = authenticated_voter
  ) then
    raise exception 'Your vote has already been used today. Reset clears it from the shared split, but you can vote again tomorrow.';
  end if;

  insert into public.basepay_dilemma_vote_locks(dilemma_date, voter_id)
  values (p_dilemma_date, authenticated_voter)
  on conflict (dilemma_date, voter_id) do nothing;

  insert into public.basepay_dilemma_votes(dilemma_date, voter_id, choice)
  values (p_dilemma_date, authenticated_voter, p_choice)
  on conflict (dilemma_date, voter_id)
  do update set choice = excluded.choice, updated_at = now();

  select public.basepay_dilemma_results(p_dilemma_date) into result;
  return result;
end;
$$;

revoke all on function public.basepay_dilemma_vote(date, smallint, uuid) from public, anon;
grant execute on function public.basepay_dilemma_vote(date, smallint, uuid) to authenticated;
