\set ON_ERROR_STOP on
set role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', false);

do $$
declare
  result json;
  save_count integer;
  other_count integer;
begin
  result := public.basepay_dilemma_vote((now() at time zone 'utc')::date, 0::smallint, auth.uid());
  save_count := (result->>'save_votes')::integer;
  other_count := (result->>'other_votes')::integer;
  if save_count <> 2 or other_count <> 1 then
    raise exception 'First authenticated vote expected aggregate 2/1, received %/%', save_count, other_count;
  end if;

  result := public.basepay_dilemma_vote((now() at time zone 'utc')::date, 1::smallint, auth.uid());
  save_count := (result->>'save_votes')::integer;
  other_count := (result->>'other_votes')::integer;
  if save_count <> 1 or other_count <> 2 then
    raise exception 'Changing a vote should decrement the previous choice and increment the new choice';
  end if;

  if (select count(*) from public.basepay_dilemma_votes where voter_id = auth.uid()) <> 1 then
    raise exception 'Each account must have only one vote per dilemma date';
  end if;

  begin
    perform public.basepay_dilemma_vote(
      (now() at time zone 'utc')::date,
      0::smallint,
      '44444444-4444-4444-8444-444444444444'
    );
    raise exception 'Expected a mismatched voter identity to be rejected';
  exception when others then
    if sqlerrm <> 'Invalid dilemma vote' then raise; end if;
  end;

  begin
    insert into public.basepay_dilemma_votes(dilemma_date,voter_id,choice)
    values ((now() at time zone 'utc')::date,'44444444-4444-4444-8444-444444444444',0);
    raise exception 'Expected RLS to reject inserting another user vote';
  exception when insufficient_privilege then
    null;
  end;
end $$;

reset role;
select set_config('request.jwt.claim.sub', '', false);
set role anon;
do $$
declare
  result json;
begin
  result := public.basepay_dilemma_results((now() at time zone 'utc')::date);
  if (result->>'save_votes')::integer <> 1 or (result->>'other_votes')::integer <> 2 then
    raise exception 'Anonymous results RPC must return aggregate counts only';
  end if;
end $$;
reset role;

do $$
begin
  if has_table_privilege('anon', 'public.basepay_dilemma_votes', 'SELECT') then
    raise exception 'Anonymous role can read individual Daily Dilemma votes';
  end if;
  if has_table_privilege('anon', 'public.basepay_dilemma_votes', 'INSERT') then
    raise exception 'Anonymous role can insert individual Daily Dilemma votes';
  end if;
  if not has_table_privilege('authenticated', 'public.basepay_dilemma_votes', 'SELECT') then
    raise exception 'Authenticated users must be able to read their own vote';
  end if;
  if not has_column_privilege('authenticated', 'public.basepay_dilemma_votes', 'choice', 'UPDATE') then
    raise exception 'Authenticated users must be able to change their own vote';
  end if;
  if not has_column_privilege('authenticated', 'public.basepay_dilemma_votes', 'updated_at', 'UPDATE') then
    raise exception 'The vote upsert must be able to update its timestamp';
  end if;
  if not has_table_privilege('anon', 'public.basepay_dilemma_counts', 'SELECT') then
    raise exception 'Anonymous users must be able to read aggregate counts';
  end if;
  if has_table_privilege('anon', 'public.basepay_dilemma_counts', 'INSERT') then
    raise exception 'Anonymous users must not write aggregate counts';
  end if;
  if has_function_privilege('anon', 'public.basepay_dilemma_vote(date,smallint,uuid)', 'EXECUTE') then
    raise exception 'Anonymous users must not execute the vote RPC';
  end if;
  if not has_function_privilege('authenticated', 'public.basepay_dilemma_vote(date,smallint,uuid)', 'EXECUTE') then
    raise exception 'Authenticated users must execute the vote RPC';
  end if;
  if not has_function_privilege('anon', 'public.basepay_dilemma_results(date)', 'EXECUTE') then
    raise exception 'Anonymous users must be able to read aggregate results';
  end if;
  if exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('basepay_dilemma_vote','basepay_dilemma_results')
      and p.prosecdef
  ) then
    raise exception 'Public Daily Dilemma RPCs must be SECURITY INVOKER';
  end if;
end $$;

set role service_role;
do $block$
declare
  v_rate_key text := repeat('a', 64);
begin
  if not public.penny_chat_consume_limit(v_rate_key, 2) then
    raise exception 'First Penny rate-limit request should pass';
  end if;
  if not public.penny_chat_consume_limit(v_rate_key, 2) then
    raise exception 'Second Penny rate-limit request should pass';
  end if;
  if public.penny_chat_consume_limit(v_rate_key, 2) then
    raise exception 'Third Penny rate-limit request should be blocked';
  end if;
  if public.penny_chat_consume_limit(v_rate_key, 2) then
    raise exception 'Further Penny rate-limit requests should remain blocked';
  end if;
  if (select request_count from private.penny_chat_rate_limits where rate_key = v_rate_key) <> 3 then
    raise exception 'Penny rate-limit counters should be capped at limit plus one';
  end if;
  if public.penny_chat_consume_limit('invalid', 2) then
    raise exception 'Invalid Penny rate-limit key should be rejected';
  end if;

  insert into private.penny_chat_rate_limits(rate_key, window_started_at, request_count)
  values (repeat('b', 64), clock_timestamp() - interval '2 days', 1);
  perform public.penny_chat_consume_limit(repeat('c', 64), 2);
  if exists (select 1 from private.penny_chat_rate_limits where rate_key = repeat('b', 64)) then
    raise exception 'Expired Penny rate-limit windows should be pruned';
  end if;
end $block$;
reset role;

do $block$
begin
  if has_function_privilege('anon', 'public.penny_chat_consume_limit(text,integer)', 'EXECUTE') then
    raise exception 'Anonymous users can consume Penny rate limits';
  end if;
  if has_function_privilege('authenticated', 'public.penny_chat_consume_limit(text,integer)', 'EXECUTE') then
    raise exception 'Authenticated users can consume Penny rate limits directly';
  end if;
  if not has_function_privilege('service_role', 'public.penny_chat_consume_limit(text,integer)', 'EXECUTE') then
    raise exception 'Service role must be able to consume Penny rate limits';
  end if;
  if has_table_privilege('anon', 'private.penny_chat_rate_limits', 'SELECT') then
    raise exception 'Anonymous users can read Penny rate-limit state';
  end if;
end $block$;

select 'BasePay Daily Dilemma database migration tests passed.' as result;
