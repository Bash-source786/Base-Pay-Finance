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
drop trigger if exists sync_basepay_dilemma_aggregate on public.basepay_dilemma_votes;
create trigger sync_basepay_dilemma_aggregate
after insert or update or delete on public.basepay_dilemma_votes
for each row execute function private.sync_basepay_dilemma_aggregate();