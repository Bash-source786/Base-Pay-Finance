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

grant select on public.basepay_dilemma_votes to authenticated;
grant insert (dilemma_date, voter_id, choice) on public.basepay_dilemma_votes to authenticated;
grant update (choice, updated_at) on public.basepay_dilemma_votes to authenticated;

drop view if exists public.basepay_dilemma_aggregates;
create table if not exists public.basepay_dilemma_aggregates (
  dilemma_date date primary key,
  save_votes bigint not null default 0 check (save_votes >= 0),
  other_votes bigint not null default 0 check (other_votes >= 0),
  updated_at timestamptz not null default now()
);
alter table public.basepay_dilemma_aggregates enable row level security;
revoke all on table public.basepay_dilemma_aggregates from public, anon, authenticated;
drop policy if exists "public can read dilemma aggregates" on public.basepay_dilemma_aggregates;
create policy "public can read dilemma aggregates"
on public.basepay_dilemma_aggregates for select to anon, authenticated
using (true);
grant select on public.basepay_dilemma_aggregates to anon, authenticated;

insert into public.basepay_dilemma_aggregates(dilemma_date, save_votes, other_votes)
select
  dilemma_date,
  count(*) filter (where choice = 0),
  count(*) filter (where choice = 1)
from public.basepay_dilemma_votes
group by dilemma_date
on conflict (dilemma_date) do update
set save_votes = excluded.save_votes,
    other_votes = excluded.other_votes,
    updated_at = now();

create or replace function private.sync_basepay_dilemma_aggregate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  save_delta integer := 0;
  other_delta integer := 0;
  vote_date date;
begin
  if tg_op = 'INSERT' then
    vote_date := new.dilemma_date;
    save_delta := case when new.choice = 0 then 1 else 0 end;
    other_delta := case when new.choice = 1 then 1 else 0 end;
  elsif tg_op = 'UPDATE' then
    vote_date := new.dilemma_date;
    save_delta := (case when new.choice = 0 then 1 else 0 end)
      - (case when old.choice = 0 then 1 else 0 end);
    other_delta := (case when new.choice = 1 then 1 else 0 end)
      - (case when old.choice = 1 then 1 else 0 end);
  elsif tg_op = 'DELETE' then
    vote_date := old.dilemma_date;
    save_delta := -(case when old.choice = 0 then 1 else 0 end);
    other_delta := -(case when old.choice = 1 then 1 else 0 end);
  end if;

  insert into public.basepay_dilemma_aggregates(dilemma_date, save_votes, other_votes)
  values (vote_date, greatest(save_delta, 0), greatest(other_delta, 0))
  on conflict (dilemma_date) do update
  set save_votes = greatest(0, public.basepay_dilemma_aggregates.save_votes + save_delta),
      other_votes = greatest(0, public.basepay_dilemma_aggregates.other_votes + other_delta),
      updated_at = now();

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function private.sync_basepay_dilemma_aggregate() from public, anon, authenticated;
drop trigger if exists sync_basepay_dilemma_aggregate on public.basepay_dilemma_votes;
create trigger sync_basepay_dilemma_aggregate
after insert or update or delete on public.basepay_dilemma_votes
for each row execute function private.sync_basepay_dilemma_aggregate();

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

  select public.basepay_dilemma_results(p_dilemma_date) into result;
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
  select coalesce(
    (
      select json_build_object(
        'save_votes', save_votes,
        'other_votes', other_votes
      )
      from public.basepay_dilemma_aggregates
      where dilemma_date = p_dilemma_date
    ),
    json_build_object('save_votes', 0, 'other_votes', 0)
  );
$$;

revoke all on function public.basepay_dilemma_vote(date, smallint, uuid) from public, anon;
revoke all on function public.basepay_dilemma_results(date) from public;
grant execute on function public.basepay_dilemma_vote(date, smallint, uuid) to authenticated;
grant execute on function public.basepay_dilemma_results(date) to anon, authenticated;
