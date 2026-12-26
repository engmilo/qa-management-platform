-- Harden get_user_organization_ids: previously any anon caller could pass
-- any user UUID and learn that user's organization IDs (security definer,
-- no auth.uid() check, GRANT ALL to anon, no fixed search_path).
-- All RLS policies call it with auth.uid(), so this guard is compatible.
CREATE OR REPLACE FUNCTION public.get_user_organization_ids(user_uuid uuid)
RETURNS SETOF uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF user_uuid IS NULL OR user_uuid <> auth.uid() THEN
    RETURN;
  END IF;
  RETURN QUERY
  SELECT m.organization_id
  FROM public.organization_members m
  WHERE m.user_id = user_uuid;
END;
$$;

REVOKE ALL ON FUNCTION public.get_user_organization_ids(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_user_organization_ids(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_user_organization_ids(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_organization_ids(uuid) TO service_role;
