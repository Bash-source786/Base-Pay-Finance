-- Per-account favourite sports teams for the Matchday dashboard.
create table if not exists public.skysource_sports_favourites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  team_id text not null check (char_length(team_id) between 1 and 80),
  team_name text not null check (char_length(team_name) between 1 and 160),
  sport text not null default '',
  league text not null default '',
  country text not null default '',
  badge_url text not null default '',
  stadium text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id,team_id)
);
create index if not exists skysource_sports_favourites_owner_created
  on public.skysource_sports_favourites(owner_id,created_at desc);
alter table public.skysource_sports_favourites enable row level security;
drop policy if exists skysource_sports_favourites_owner_all on public.skysource_sports_favourites;
create policy skysource_sports_favourites_owner_all
  on public.skysource_sports_favourites
  for all to authenticated
  using (owner_id=(select auth.uid()))
  with check (owner_id=(select auth.uid()));
revoke all on public.skysource_sports_favourites from anon;
grant select,insert,update,delete on public.skysource_sports_favourites to authenticated;
