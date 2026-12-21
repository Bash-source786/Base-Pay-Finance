-- Keep the SECURITY DEFINER DDL helper out of the exposed client RPC surface.
revoke all on function public.rls_auto_enable() from public, anon, authenticated;
