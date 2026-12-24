
create table if not exists public.skysource_automations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid not null,
  agent_id uuid not null,
  name text not null check (char_length(name) between 1 and 80),
  prompt text not null check (char_length(prompt) between 1 and 12000),
  cadence text not null check (cadence in ('once','hourly','daily','weekly')),
  timezone text not null default 'UTC',
  next_run_at timestamptz not null,
  last_run_at timestamptz,
  status text not null default 'active' check (status in ('active','paused','completed')),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint skysource_automations_workspace_owner_fkey
    foreign key (workspace_id, owner_id)
    references public.skysource_workspaces(id, owner_id) on delete cascade,
  constraint skysource_automations_agent_workspace_owner_fkey
    foreign key (agent_id, workspace_id, owner_id)
    references public.skysource_agents(id, workspace_id, owner_id) on delete cascade
);
create index if not exists skysource_automations_due_idx
  on public.skysource_automations(next_run_at)
  where status = 'active';
create index if not exists skysource_automations_owner_idx
  on public.skysource_automations(owner_id, created_at desc);
alter table public.skysource_automations enable row level security;
revoke all on public.skysource_automations from anon, authenticated;
