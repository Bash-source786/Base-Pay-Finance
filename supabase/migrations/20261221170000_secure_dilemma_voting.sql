-- Guest picks stay local. Only authenticated accounts contribute to the shared
-- aggregate, and the database derives the voter identity from auth.uid().
create table if not exists public.basepay_dilemma_counts (
  dilemma_date date primary key,
  save_votes bigint not null default 0 check (save_votes >= 0),
  other_votes bigint not null default 0 check (other_votes >= 0),
  updated_at timestamptz not null default now()
);

alter table public.basepay_dilemma_counts enable row level security;
revoke all on table public.basepay_dilemma_counts from public, anon, authenticated;
grant select on table public.basepay_dilemma_counts to anon, authenticated;
drop policy if exists "Daily dilemma totals are public" on public.basepay_dilemma_counts;
create policy "Daily dilemma totals are public"
  on public.basepay_dilemma_counts
  for select to anon, authenticated
  using (true);

-- Preserve the aggregate represented by existing votes before adding the trigger.
insert into public.basepay_dilemma_counts (dilemma_date, save_votes, other_votes)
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

-- Raw voter identifiers and individual choices are private to each signed-in
-- voter. No anonymous role can write directly or call the vote RPC.
revoke all on table public.basepay_dilemma_votes from public, anon, authenticated;
grant select, insert on table public.basepay_dilemma_votes to authenticated;
grant update (choice, updated_at) on table public.basepay_dilemma_votes to authenticated;
drop policy if exists "Dilemma users read own vote" on public.basepay_dilemma_votes;
drop policy if exists "Dilemma users insert own vote" on public.basepay_dilemma_votes;
drop policy if exists "Dilemma users update own vote" on public.basepay_dilemma_votes;
create policy "Dilemma users read own vote"
  on public.basepay_dilemma_votes
  for select to authenticated
  using (voter_id = (select auth.uid()));
create policy "Dilemma users insert own vote"
  on public.basepay_dilemma_votes
  for insert to authenticated
  with check (voter_id = (select auth.uid()));
create policy "Dilemma users update own vote"
  on public.basepay_dilemma_votes
  for update to authenticated
  using (voter_id = (select auth.uid()))
  with check (voter_id = (select auth.uid()));

create schema if not exists private;
create or replace function private.refresh_basepay_dilemma_counts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if tg_op = 'INSERT' then
    insert into public.basepay_dilemma_counts (dilemma_date, save_votes, other_votes)
    values (new.dilemma_date, (new.choice = 0)::integer, (new.choice = 1)::integer)
    on conflict (dilemma_date) do update
      set save_votes = public.basepay_dilemma_counts.save_votes + (new.choice = 0)::integer,
          other_votes = public.basepay_dilemma_counts.other_votes + (new.choice = 1)::integer,
          updated_at = now();
    return new;
  elsif tg_op = 'DELETE' then
    update public.basepay_dilemma_counts
      set save_votes = save_votes - (old.choice = 0)::integer,
          other_votes = other_votes - (old.choice = 1)::integer,
          updated_at = now()
      where dilemma_date = old.dilemma_date;
    delete from public.basepay_dilemma_counts
      where dilemma_date = old.dilemma_date
        and save_votes = 0 and other_votes = 0;
    return old;
  elsif tg_op = 'UPDATE' then
    if old.dilemma_date = new.dilemma_date and old.choice = new.choice then
      return new;
    end if;
    update public.basepay_dilemma_counts
      set save_votes = save_votes - (old.choice = 0)::integer,
          other_votes = other_votes - (old.choice = 1)::integer,
          updated_at = now()
      where dilemma_date = old.dilemma_date;
    delete from public.basepay_dilemma_counts
      where dilemma_date = old.dilemma_date
        and save_votes = 0 and other_votes = 0;
    insert into public.basepay_dilemma_counts (dilemma_date, save_votes, other_votes)
    values (new.dilemma_date, (new.choice = 0)::integer, (new.choice = 1)::integer)
    on conflict (dilemma_date) do update
      set save_votes = public.basepay_dilemma_counts.save_votes + (new.choice = 0)::integer,
          other_votes = public.basepay_dilemma_counts.other_votes + (new.choice = 1)::integer,
          updated_at = now();
    return new;
  end if;
  return null;
end;
$function$;

revoke all on function private.refresh_basepay_dilemma_counts() from public, anon, authenticated;
drop trigger if exists refresh_basepay_dilemma_counts on public.basepay_dilemma_votes;
create trigger refresh_basepay_dilemma_counts
  after insert or update or delete on public.basepay_dilemma_votes
  for each row execute function private.refresh_basepay_dilemma_counts();

create or replace function public.basepay_dilemma_vote(
  p_dilemma_date date,
  p_choice smallint,
  p_voter_id uuid
)
returns json
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  result json;
begin
  if (select auth.uid()) is null
     or p_voter_id is distinct from (select auth.uid())
     or p_dilemma_date is null
     or p_choice is null
     or p_dilemma_date < (now() at time zone 'utc')::date - 1
     or p_dilemma_date > (now() at time zone 'utc')::date
     or p_choice not in (0, 1) then
    raise exception 'Invalid dilemma vote';
  end if;

  insert into public.basepay_dilemma_votes (dilemma_date, voter_id, choice)
  values (p_dilemma_date, (select auth.uid()), p_choice)
  on conflict (dilemma_date, voter_id)
  do update set choice = excluded.choice, updated_at = now();

  select json_build_object(
    'save_votes', coalesce(c.save_votes, 0),
    'other_votes', coalesce(c.other_votes, 0)
  ) into result
  from (select p_dilemma_date as dilemma_date) requested
  left join public.basepay_dilemma_counts c using (dilemma_date);

  return result;
end;
$function$;

create or replace function public.basepay_dilemma_results(p_dilemma_date date)
returns json
language sql
stable
security invoker
set search_path = ''
as $function$
  select json_build_object(
    'save_votes', coalesce(c.save_votes, 0),
    'other_votes', coalesce(c.other_votes, 0)
  )
  from (select p_dilemma_date as dilemma_date) requested
  left join public.basepay_dilemma_counts c using (dilemma_date);
$function$;

revoke all on function public.basepay_dilemma_vote(date, smallint, uuid) from public, anon;
grant execute on function public.basepay_dilemma_vote(date, smallint, uuid) to authenticated;
revoke all on function public.basepay_dilemma_results(date) from public;
grant execute on function public.basepay_dilemma_results(date) to anon, authenticated;

comment on table public.basepay_dilemma_votes is
  'Private authenticated votes for BasePay Daily Dilemma; guests vote locally in their browser.';
comment on table public.basepay_dilemma_counts is
  'Public daily aggregates only; raw voter identifiers and individual choices remain private.';
