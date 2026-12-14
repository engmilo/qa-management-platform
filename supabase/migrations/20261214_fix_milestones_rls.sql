-- Fix milestones RLS: replace permissive qual=true policies with org isolation
-- Backfill any legacy NULL org rows from their project first
update public.milestones m
set organization_id = p.organization_id
from public.projects p
where m.project_id = p.id
  and m.organization_id is null;

drop policy if exists "Milestones read for authenticated" on public.milestones;
drop policy if exists "Milestones write for authenticated" on public.milestones;

create policy "milestones_isolation" on public.milestones
for all
using (organization_id in (select get_user_organization_ids(auth.uid())))
with check (organization_id in (select get_user_organization_ids(auth.uid())));
