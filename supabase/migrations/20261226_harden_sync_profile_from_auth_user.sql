-- Harden sync_profile_from_auth_user trigger function: previously GRANT ALL
-- to anon and authenticated, search_path=public. It returns trigger, so
-- direct calls were already blocked, but grants should match the other
-- trigger guard (enforce_rls_update_guard). Body already qualifies
-- public.profiles, so search_path='' is safe.
ALTER FUNCTION public.sync_profile_from_auth_user() SET search_path = '';

REVOKE ALL ON FUNCTION public.sync_profile_from_auth_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_profile_from_auth_user() TO service_role;
