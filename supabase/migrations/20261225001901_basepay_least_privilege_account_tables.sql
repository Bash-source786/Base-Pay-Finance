-- BasePay account tables should never be writable or truncatable by anonymous visitors.
-- Keep authenticated CRUD behind the existing owner-scoped RLS policies.
revoke all on table public.profiles, public.user_progress from anon;
revoke truncate, references, trigger on table public.profiles, public.user_progress
  from public, anon, authenticated;

-- Future public tables require explicit grants rather than inheriting anonymous access.
alter default privileges for role postgres in schema public
  revoke all on tables from anon;
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger on tables from public, anon, authenticated;

comment on table public.profiles is
  'Account profile table. Browser access is authenticated and constrained by owner-scoped RLS; anonymous access is revoked.';
comment on table public.user_progress is
  'Legacy progress table. Browser access is authenticated and constrained by owner-scoped RLS; anonymous access is revoked.';
