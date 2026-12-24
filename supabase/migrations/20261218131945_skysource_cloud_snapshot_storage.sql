
create table if not exists public.skysource_snapshots (
  singleton boolean primary key default true check (singleton),
  payload jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.skysource_snapshots enable row level security;
revoke all on public.skysource_snapshots from public, authenticated;
grant select, insert, update, delete on public.skysource_snapshots to anon;
drop policy if exists skysource_snapshot_token_access on public.skysource_snapshots;
create policy skysource_snapshot_token_access
on public.skysource_snapshots
for all to anon
using (
  md5(coalesce(current_setting('request.headers', true), '{}')::jsonb ->> 'x-skysource-token') = 'fde9dec6872965e6a275755509631f02'
)
with check (
  md5(coalesce(current_setting('request.headers', true), '{}')::jsonb ->> 'x-skysource-token') = 'fde9dec6872965e6a275755509631f02'
);
