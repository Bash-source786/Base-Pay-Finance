-- Invite-only access to Pip. Sign-in is shared with BasePay, so nothing here touches auth:
-- the Edge Function only serves accounts listed in skysource_members.
--
-- For the owner, in the Supabase SQL editor:
--   select * from public.skysource_make_invites(20, 'beta');           20 one-use codes, shown only this once
--   select * from public.skysource_list_invites();                     which are unused, used, expired or disabled
--   select public.skysource_disable_invite('PULSE-XXXX-XXXX');         stop a code (or give its id from the list)

create extension if not exists pgcrypto;

create table if not exists public.skysource_invites (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  label text not null default '',
  max_uses integer not null default 1 check (max_uses > 0),
  uses integer not null default 0 check (uses between 0 and max_uses),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  disabled boolean not null default false
);

create table if not exists public.skysource_invite_attempts (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  window_start timestamptz not null default now(),
  attempts integer not null default 0
);

do $$
begin
  if to_regclass('public.skysource_members') is null then
    create table public.skysource_members (
      owner_id uuid primary key references auth.users(id) on delete cascade,
      invite_id uuid references public.skysource_invites(id) on delete set null,
      joined_at timestamptz not null default now()
    );
    insert into public.skysource_members(owner_id) select distinct owner_id from public.skysource_workspaces;
  end if;
end $$;

alter table public.skysource_invites enable row level security;
alter table public.skysource_invite_attempts enable row level security;
alter table public.skysource_members enable row level security;
revoke all on table public.skysource_invites, public.skysource_invite_attempts, public.skysource_members from public, anon, authenticated;

create or replace function public.skysource_invite_hash(code text) returns text
language sql immutable set search_path = pg_catalog, pg_temp
as $$ select encode(sha256(convert_to(regexp_replace(upper(code), '[^A-Z0-9]', '', 'g'), 'UTF8')), 'hex') $$;

create or replace function public.skysource_make_invites(how_many integer, for_label text default '', uses_each integer default 1, valid_until timestamptz default null)
returns table (code text)
language plpgsql set search_path = pg_catalog, extensions, public, pg_temp
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea;
begin
  if how_many is null or how_many not between 1 and 500 then raise exception 'Make between 1 and 500 codes at a time.'; end if;
  for n in 1..how_many loop
    bytes := gen_random_bytes(8);
    code := 'PULSE-';
    for i in 0..7 loop
      code := code || substr(alphabet, (get_byte(bytes, i) & 31) + 1, 1) || case when i = 3 then '-' else '' end;
    end loop;
    insert into public.skysource_invites(code_hash, label, max_uses, expires_at)
      values (public.skysource_invite_hash(code), coalesce(for_label, ''), uses_each, valid_until);
    return next;
  end loop;
end $$;

create or replace function public.skysource_list_invites()
returns table (id uuid, label text, status text, uses integer, max_uses integer, expires_at timestamptz, created_at timestamptz)
language sql stable set search_path = pg_catalog, pg_temp
as $$
  select i.id, i.label,
    case when i.disabled then 'disabled' when i.uses >= i.max_uses then 'used' when i.expires_at <= now() then 'expired'
      when i.uses > 0 then 'partly used' else 'unused' end,
    i.uses, i.max_uses, i.expires_at, i.created_at
  from public.skysource_invites i order by i.created_at desc, i.label, i.id
$$;

create or replace function public.skysource_disable_invite(code_or_id text) returns text
language plpgsql set search_path = pg_catalog, pg_temp
as $$
begin
  update public.skysource_invites i set disabled = true
    where i.code_hash = public.skysource_invite_hash(code_or_id) or i.id::text = lower(trim(code_or_id));
  return case when found then 'disabled' else 'no such code' end;
end $$;

create or replace function public.skysource_redeem_invite(person uuid, hash text) returns text
language plpgsql set search_path = pg_catalog, pg_temp
as $$
declare
  used_invite uuid;
begin
  perform pg_advisory_xact_lock(hashtext('skysource-invite:' || person));
  if exists (select 1 from public.skysource_members m where m.owner_id = person) then return 'member'; end if;
  if exists (select 1 from public.skysource_invite_attempts a where a.owner_id = person
      and a.attempts >= 10 and a.window_start > now() - interval '1 hour') then return 'attempts'; end if;
  update public.skysource_invites i set uses = i.uses + 1
    where i.code_hash = hash and not i.disabled and i.uses < i.max_uses and (i.expires_at is null or i.expires_at > now())
    returning i.id into used_invite;
  if used_invite is null then
    insert into public.skysource_invite_attempts as a (owner_id, attempts) values (person, 1)
      on conflict (owner_id) do update set
        attempts = case when a.window_start > now() - interval '1 hour' then a.attempts + 1 else 1 end,
        window_start = case when a.window_start > now() - interval '1 hour' then a.window_start else now() end;
    return 'invalid';
  end if;
  insert into public.skysource_members(owner_id, invite_id) values (person, used_invite);
  delete from public.skysource_invite_attempts a where a.owner_id = person;
  return 'joined';
end $$;

revoke all on function
  public.skysource_invite_hash(text),
  public.skysource_make_invites(integer, text, integer, timestamptz),
  public.skysource_list_invites(),
  public.skysource_disable_invite(text),
  public.skysource_redeem_invite(uuid, text)
from public, anon, authenticated;