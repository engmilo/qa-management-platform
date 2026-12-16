-- Fix comments RLS: isolate via parent test_case / defect
-- Comments has no organization_id, so isolation goes through
-- test_cases.organization_id and defects.organization_id

ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS comments_select ON public.comments;
DROP POLICY IF EXISTS comments_delete ON public.comments;
DROP POLICY IF EXISTS comments_insert ON public.comments;

CREATE POLICY comments_isolation ON public.comments
FOR ALL
TO public
USING (
  (entity_type = 'test_case' AND EXISTS (
    SELECT 1 FROM public.test_cases
    WHERE test_cases.id = comments.entity_id
      AND test_cases.organization_id IN (SELECT get_user_organization_ids(auth.uid()))
  ))
  OR
  (entity_type = 'defect' AND EXISTS (
    SELECT 1 FROM public.defects
    WHERE defects.id = comments.entity_id
      AND defects.organization_id IN (SELECT get_user_organization_ids(auth.uid()))
  ))
)
WITH CHECK (
  (entity_type = 'test_case' AND EXISTS (
    SELECT 1 FROM public.test_cases
    WHERE test_cases.id = comments.entity_id
      AND test_cases.organization_id IN (SELECT get_user_organization_ids(auth.uid()))
  ))
  OR
  (entity_type = 'defect' AND EXISTS (
    SELECT 1 FROM public.defects
    WHERE defects.id = comments.entity_id
      AND defects.organization_id IN (SELECT get_user_organization_ids(auth.uid()))
  ))
);
