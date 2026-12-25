-- Remove the unused rate-limit backend left by the retired experimental chat.
-- The public Edge Function remains a 410-only compatibility stub; no chat or model
-- integration is part of BasePay.

drop function if exists public.penny_chat_consume_limit(text, integer);
drop table if exists private.penny_chat_rate_limits;
