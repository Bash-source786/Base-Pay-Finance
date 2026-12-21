\set ON_ERROR_STOP on
DO $$ BEGIN CREATE ROLE anon NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE authenticated NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE service_role NOLOGIN BYPASSRLS; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

create schema if not exists auth;
create schema if not exists private;
grant usage on schema public, auth to anon, authenticated, service_role;
create or replace function auth.uid()
returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant execute on function auth.uid() to public;

create table public.basepay_dilemma_votes (
  dilemma_date date not null,
  voter_id uuid not null,
  choice smallint not null check (choice in (0,1)),
  updated_at timestamptz not null default now(),
  primary key (dilemma_date, voter_id)
);
alter table public.basepay_dilemma_votes enable row level security;

insert into public.basepay_dilemma_votes(dilemma_date,voter_id,choice)
values
  ((now() at time zone 'utc')::date,'11111111-1111-4111-8111-111111111111',0),
  ((now() at time zone 'utc')::date,'22222222-2222-4222-8222-222222222222',1);
