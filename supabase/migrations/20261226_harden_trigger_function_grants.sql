-- Harden remaining trigger functions: set_updated_at and
-- update_updated_at_column had GRANT ALL to anon/authenticated and no
-- fixed search_path. prevent_api_key_identity_change had authenticated
-- execute. All return trigger, so direct calls were already blocked.
-- Bodies reference no tables, only NEW fields and pg_catalog builtins,
-- so search_path='' is safe. Trigger firing does not check caller
-- execute privilege.
ALTER FUNCTION public.set_updated_at() SET search_path = '';
ALTER FUNCTION public.update_updated_at_column() SET search_path = '';

REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_api_key_identity_change() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.set_updated_at() TO service_role;
GRANT EXECUTE ON FUNCTION public.update_updated_at_column() TO service_role;
GRANT EXECUTE ON FUNCTION public.prevent_api_key_identity_change() TO service_role;
