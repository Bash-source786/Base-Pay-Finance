-- Durable, atomic per-minute rate limits for the Penny Edge Function.
-- The private table is not exposed through PostgREST; only a server-side RPC
-- callable by service_role can consume a limit.
create schema if not exists private authorization postgres;
revoke all on schema private from public, anon, authenticated, service_role;

create table if not exists private.penny_chat_rate_limits (
  rate_key text primary key check (char_length(rate_key) = 64),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0)
);

alter table private.penny_chat_rate_limits enable row level security;
revoke all on table private.penny_chat_rate_limits from public, anon, authenticated;
grant usage on schema private to service_role;
grant select, insert, update, delete on table private.penny_chat_rate_limits to service_role;
create index if not exists penny_chat_rate_limits_window_started_at_idx
  on private.penny_chat_rate_limits(window_started_at);

create or replace function public.penny_chat_consume_limit(p_rate_key text, p_limit integer)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_now timestamptz := clock_timestamp();
  v_count integer;
begin
  if p_rate_key is null
     or char_length(p_rate_key) <> 64
     or p_limit is null
     or p_limit < 1
     or p_limit > 100 then
    return false;
  end if;

  -- Keep only recent windows so rotating IPs cannot grow this table forever.
  delete from private.penny_chat_rate_limits
  where window_started_at < v_now - interval '1 day';

  insert into private.penny_chat_rate_limits as existing_window
    (rate_key, window_started_at, request_count)
  values
    (p_rate_key, v_now, 1)
  on conflict (rate_key) do update
    set window_started_at = case
          when existing_window.window_started_at <= v_now - interval '1 minute' then v_now
          else existing_window.window_started_at
        end,
        request_count = case
          when existing_window.window_started_at <= v_now - interval '1 minute' then 1
          else least(existing_window.request_count + 1, p_limit + 1)
        end
  returning request_count into v_count;

  return v_count <= p_limit;
end;
$function$;

revoke all on function public.penny_chat_consume_limit(text, integer) from public, anon, authenticated;
grant execute on function public.penny_chat_consume_limit(text, integer) to service_role;

comment on table private.penny_chat_rate_limits is
  'Private atomic rate-limit windows for server-side Penny chat requests.';
comment on function public.penny_chat_consume_limit(text, integer) is
  'Atomically consumes a one-minute rate-limit token; callable only by service_role.';
