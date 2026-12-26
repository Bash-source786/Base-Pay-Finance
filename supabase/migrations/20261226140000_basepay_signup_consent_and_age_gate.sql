-- Enforce and record BasePay's minimum-age and Terms confirmation at account creation.
-- The client sends the explicit attestations as Supabase signup user metadata.
-- The trigger records a server timestamp and keeps the audit row inaccessible to end users.

create table if not exists public.basepay_signup_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  terms_version text not null,
  terms_accepted_at timestamptz not null default now(),
  age_minimum smallint not null default 13 check (age_minimum = 13),
  age_confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.basepay_signup_consents enable row level security;
revoke all on table public.basepay_signup_consents from public, anon, authenticated;
grant all on table public.basepay_signup_consents to service_role;

create or replace function public.record_basepay_signup_consent()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  metadata jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if metadata ->> 'basepay_terms_accepted' is distinct from 'true'
     or metadata ->> 'basepay_age_13_confirmed' is distinct from 'true'
     or metadata ->> 'basepay_terms_version' is distinct from '2026-12-26' then
    raise exception 'BasePay signup requires acceptance of the current Terms and confirmation of the minimum age.';
  end if;

  insert into public.basepay_signup_consents (
    user_id, terms_version, terms_accepted_at, age_minimum, age_confirmed_at
  ) values (
    new.id, '2026-12-26', now(), 13, now()
  );
  return new;
end;
$$;

revoke all on function public.record_basepay_signup_consent() from public, anon, authenticated;

drop trigger if exists basepay_record_signup_consent on auth.users;
create trigger basepay_record_signup_consent
after insert on auth.users
for each row execute function public.record_basepay_signup_consent();
