grant usage on schema private to service_role;
grant select, insert, update on table private.penny_chat_rate_limits to service_role;

alter function public.penny_chat_consume_limit(text, integer) security invoker;
revoke all on function public.penny_chat_consume_limit(text, integer) from public, anon, authenticated;
grant execute on function public.penny_chat_consume_limit(text, integer) to service_role;
