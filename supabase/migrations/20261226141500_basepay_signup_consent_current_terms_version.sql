-- Keep the signup consent record aligned with the current Terms version (26 December 2026).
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
