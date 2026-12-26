-- audit_logs insert only checked org membership, so any member could
-- forge entries in another member's name. Bind user_id and user_email
-- to the authenticated user. App callers already insert their own
-- id/email; service-role API key logging bypasses RLS.
DROP POLICY IF EXISTS audit_logs_insert_own_org ON public.audit_logs;
CREATE POLICY audit_logs_insert_own_org ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM public.organization_members
      WHERE user_id = auth.uid()
    )
    AND user_id = auth.uid()
    AND (user_email IS NULL OR user_email = auth.jwt() ->> 'email')
  );

-- api_key_audit_log insert checked user_id only. Also require the
-- organization to be one the user belongs to.
DROP POLICY IF EXISTS audit_insert_own ON public.api_key_audit_log;
CREATE POLICY audit_insert_own ON public.api_key_audit_log
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND organization_id IN (
      SELECT organization_id FROM public.organization_members
      WHERE user_id = auth.uid()
    )
  );
