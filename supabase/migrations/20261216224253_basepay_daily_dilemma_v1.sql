-- BasePay Daily Dilemma aggregate voting
-- Run once in the BasePay Supabase SQL Editor.
-- Stores only a random per-browser voter ID, date and two-choice answer.
-- No names, email addresses, balances, XP, or public player profiles are stored.

create table if not exists public.basepay_dilemma_votes (
  dilemma_date date not null,
  voter_id uuid not null,
  choice smallint not null check (choice in (0, 1)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (dilemma_date, voter_id)
);

alter table public.basepay_dilemma_votes enable row level security;
revoke all on public.basepay_dilemma_votes from anon, authenticated;

create or replace function public.basepay_dilemma_vote(
  p_dilemma_date date,
  p_choice smallint,
  p_voter_id uuid
)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare result json;
begin
  if p_dilemma_date < (now() at time zone 'utc')::date - 1
     or p_dilemma_date > (now() at time zone 'utc')::date
     or p_choice not in (0,1) then
    raise exception 'Invalid dilemma vote';
  end if;
  insert into public.basepay_dilemma_votes(dilemma_date,voter_id,choice)
  values(p_dilemma_date,p_voter_id,p_choice)
  on conflict (dilemma_date,voter_id)
  do update set choice=excluded.choice, updated_at=now();

  select json_build_object(
    'save_votes', count(*) filter (where choice=0),
    'other_votes', count(*) filter (where choice=1)
  ) into result
  from public.basepay_dilemma_votes where dilemma_date=p_dilemma_date;
  return result;
end;
$$;

create or replace function public.basepay_dilemma_results(p_dilemma_date date)
returns json
language sql
security definer
set search_path = ''
as $$
  select json_build_object(
    'save_votes', count(*) filter (where choice=0),
    'other_votes', count(*) filter (where choice=1)
  )
  from public.basepay_dilemma_votes
  where dilemma_date=p_dilemma_date;
$$;

revoke all on function public.basepay_dilemma_vote(date,smallint,uuid) from public;
revoke all on function public.basepay_dilemma_results(date) from public;
grant execute on function public.basepay_dilemma_vote(date,smallint,uuid) to anon, authenticated;
grant execute on function public.basepay_dilemma_results(date) to anon, authenticated;
