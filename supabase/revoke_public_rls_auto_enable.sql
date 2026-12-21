-- This helper is a SECURITY DEFINER function intended for privileged DDL
-- automation only. It is not a client RPC and must not be callable by API roles.
revoke all on function public.rls_auto_enable() from public, anon, authenticated;
