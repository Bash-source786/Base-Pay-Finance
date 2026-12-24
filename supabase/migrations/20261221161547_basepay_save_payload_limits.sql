-- Bound account-save payloads at the database boundary. The client stores
-- three simulator save slots in one JSON object; current saves are only a few KB.
alter table public.basepay_saves
  add constraint basepay_saves_payload_shape_check
  check (jsonb_typeof(save_data) = 'object');

alter table public.basepay_saves
  add constraint basepay_saves_payload_size_check
  check (octet_length(save_data::text) <= 2000000);
