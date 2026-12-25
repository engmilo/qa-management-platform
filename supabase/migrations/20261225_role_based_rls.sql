begin;

create or replace function public.has_org_role(
  p_organization_id uuid,
  p_roles public.user_role[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = p_organization_id
      and m.user_id = auth.uid()
      and m.role = any (p_roles)
  );
$$;

revoke all on function public.has_org_role(uuid, public.user_role[]) from public, anon;
grant execute on function public.has_org_role(uuid, public.user_role[]) to authenticated, service_role;

do $$
declare
  r record;
begin
  for r in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'api_test_cases','api_test_collections','api_test_results','api_test_runs',
        'comments','defects','execution_steps','milestones','organization_members',
        'organizations','performance_test_results','performance_tests','projects',
        'releases','requirements','test_case_requirements','test_case_steps',
        'test_cases','test_execution_steps','test_executions','test_plans',
        'test_runs','test_suite_cases','test_suites','visual_baselines',
        'visual_test_projects','visual_test_results','visual_test_runs'
      )
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;

  for r in
    select unnest(array[
      'api_test_cases','api_test_collections','api_test_results','api_test_runs',
      'comments','defects','execution_steps','milestones','organization_members',
      'organizations','performance_test_results','performance_tests','projects',
      'releases','requirements','test_case_requirements','test_case_steps',
      'test_cases','test_execution_steps','test_executions','test_plans',
      'test_runs','test_suite_cases','test_suites','visual_baselines',
      'visual_test_projects','visual_test_results','visual_test_runs'
    ]) as tablename
  loop
    execute format('alter table public.%I enable row level security', r.tablename);
  end loop;
end;
$$;

revoke insert, update, delete on table
  public.organization_members,
  public.api_test_cases,
  public.api_test_collections,
  public.api_test_results,
  public.api_test_runs,
  public.performance_test_results,
  public.performance_tests,
  public.visual_baselines,
  public.visual_test_projects,
  public.visual_test_results,
  public.visual_test_runs
from authenticated;

revoke insert, delete on table public.organizations from authenticated;
revoke update on table public.comments, public.test_case_requirements, public.test_suite_cases from authenticated;

-- Least privilege: authenticated-only RLS, so anon needs no table grants.
do $$
declare
  r record;
begin
  for r in
    select unnest(array[
      'api_test_cases','api_test_collections','api_test_results','api_test_runs',
      'comments','defects','execution_steps','milestones','organization_members',
      'organizations','performance_test_results','performance_tests','projects',
      'releases','requirements','test_case_requirements','test_case_steps',
      'test_cases','test_execution_steps','test_executions','test_plans',
      'test_runs','test_suite_cases','test_suites','visual_baselines',
      'visual_test_projects','visual_test_results','visual_test_runs'
    ]) as tablename
  loop
    execute format('revoke all on table public.%I from public, anon', r.tablename);
    execute format('revoke truncate, references, trigger on table public.%I from authenticated', r.tablename);
  end loop;
end;
$$;

create policy rls_select on public.organizations
for select to authenticated
using (id in (select public.get_user_organization_ids(auth.uid())));

create policy rls_update on public.organizations
for update to authenticated
using (public.has_org_role(id, array['super_admin','org_admin']::public.user_role[]))
with check (public.has_org_role(id, array['super_admin','org_admin']::public.user_role[]));

create policy rls_select on public.organization_members
for select to authenticated
using (organization_id in (select public.get_user_organization_ids(auth.uid())));

do $$
declare
  r record;
  v_roles text;
  a constant text := 'array[''super_admin'',''org_admin'']::public.user_role[]';
  am constant text := 'array[''super_admin'',''org_admin'',''qa_manager'']::public.user_role[]';
  ame constant text := 'array[''super_admin'',''org_admin'',''qa_manager'',''qa_engineer'']::public.user_role[]';
  amd constant text := 'array[''super_admin'',''org_admin'',''qa_manager'',''developer'']::public.user_role[]';
begin
  for r in
    select * from (values
      ('projects','AM','AM','A'),
      ('requirements','AM','AM','A'),
      ('test_cases','AME','AME','AM'),
      ('test_plans','AM','AM','AM'),
      ('test_suites','AME','AME','AM'),
      ('milestones','AM','AM','A'),
      ('releases','AM','AM','AM'),
      ('defects','AME','AMD','AM'),
      ('test_runs','AME','AME','AM'),
      ('test_executions','AME','AME','AM'),
      ('api_test_cases',null,null,null),
      ('api_test_collections',null,null,null),
      ('api_test_results',null,null,null),
      ('api_test_runs',null,null,null),
      ('performance_test_results',null,null,null),
      ('performance_tests',null,null,null),
      ('visual_baselines',null,null,null),
      ('visual_test_projects',null,null,null),
      ('visual_test_results',null,null,null),
      ('visual_test_runs',null,null,null)
    ) as t(table_name, insert_code, update_code, delete_code)
  loop
    execute format(
      'create policy rls_select on public.%I for select to authenticated using (organization_id in (select public.get_user_organization_ids(auth.uid())))',
      r.table_name
    );

    if r.insert_code is not null then
      v_roles := case r.insert_code when 'A' then a when 'AM' then am when 'AME' then ame when 'AMD' then amd end;
      execute format(
        'create policy rls_insert on public.%I for insert to authenticated with check (public.has_org_role(organization_id, %s))',
        r.table_name, v_roles
      );
    end if;

    if r.update_code is not null then
      v_roles := case r.update_code when 'A' then a when 'AM' then am when 'AME' then ame when 'AMD' then amd end;
      execute format(
        'create policy rls_update on public.%I for update to authenticated using (public.has_org_role(organization_id, %s)) with check (public.has_org_role(organization_id, %s))',
        r.table_name, v_roles, v_roles
      );
    end if;

    if r.delete_code is not null then
      v_roles := case r.delete_code when 'A' then a when 'AM' then am when 'AME' then ame when 'AMD' then amd end;
      execute format(
        'create policy rls_delete on public.%I for delete to authenticated using (public.has_org_role(organization_id, %s))',
        r.table_name, v_roles
      );
    end if;
  end loop;
end;
$$;

create policy rls_select on public.comments
for select to authenticated
using (
  (
    entity_type = 'test_case'
    and exists (
      select 1 from public.test_cases p
      where p.id = comments.entity_id
        and p.organization_id in (select public.get_user_organization_ids(auth.uid()))
    )
  )
  or (
    entity_type = 'defect'
    and exists (
      select 1 from public.defects p
      where p.id = comments.entity_id
        and p.organization_id in (select public.get_user_organization_ids(auth.uid()))
    )
  )
);

create policy rls_insert on public.comments
for insert to authenticated
with check (
  author_id = auth.uid()
  and (
    (
      entity_type = 'test_case'
      and exists (
        select 1 from public.test_cases p
        where p.id = comments.entity_id
          and p.organization_id in (select public.get_user_organization_ids(auth.uid()))
      )
    )
    or (
      entity_type = 'defect'
      and exists (
        select 1 from public.defects p
        where p.id = comments.entity_id
          and p.organization_id in (select public.get_user_organization_ids(auth.uid()))
      )
    )
  )
);

create policy rls_delete on public.comments
for delete to authenticated
using (
  author_id = auth.uid()
  and (
    (
      entity_type = 'test_case'
      and exists (
        select 1 from public.test_cases p
        where p.id = comments.entity_id
          and p.organization_id in (select public.get_user_organization_ids(auth.uid()))
      )
    )
    or (
      entity_type = 'defect'
      and exists (
        select 1 from public.defects p
        where p.id = comments.entity_id
          and p.organization_id in (select public.get_user_organization_ids(auth.uid()))
      )
    )
  )
);

do $$
declare
  r record;
  ame constant text := 'array[''super_admin'',''org_admin'',''qa_manager'',''qa_engineer'']::public.user_role[]';
  am constant text := 'array[''super_admin'',''org_admin'',''qa_manager'']::public.user_role[]';
begin
  for r in
    select unnest(array['execution_steps','test_execution_steps']) as table_name
  loop
    execute format(
      'create policy rls_select on public.%I for select to authenticated using (exists (select 1 from public.test_executions p where p.id = test_execution_id and p.organization_id in (select public.get_user_organization_ids(auth.uid()))))',
      r.table_name
    );
    execute format(
      'create policy rls_insert on public.%I for insert to authenticated with check (exists (select 1 from public.test_executions p where p.id = test_execution_id and public.has_org_role(p.organization_id, %s)))',
      r.table_name, ame
    );
    execute format(
      'create policy rls_update on public.%I for update to authenticated using (exists (select 1 from public.test_executions p where p.id = test_execution_id and public.has_org_role(p.organization_id, %s))) with check (exists (select 1 from public.test_executions p where p.id = test_execution_id and public.has_org_role(p.organization_id, %s)))',
      r.table_name, ame, ame
    );
    execute format(
      'create policy rls_delete on public.%I for delete to authenticated using (exists (select 1 from public.test_executions p where p.id = test_execution_id and public.has_org_role(p.organization_id, %s)))',
      r.table_name, am
    );
  end loop;
end;
$$;

create policy rls_select on public.test_case_steps
for select to authenticated
using (exists (
  select 1 from public.test_cases p
  where p.id = test_case_steps.test_case_id
    and p.organization_id in (select public.get_user_organization_ids(auth.uid()))
));

create policy rls_insert on public.test_case_steps
for insert to authenticated
with check (exists (
  select 1 from public.test_cases p
  where p.id = test_case_steps.test_case_id
    and public.has_org_role(p.organization_id, array['super_admin','org_admin','qa_manager','qa_engineer']::public.user_role[])
));

create policy rls_update on public.test_case_steps
for update to authenticated
using (exists (
  select 1 from public.test_cases p
  where p.id = test_case_steps.test_case_id
    and public.has_org_role(p.organization_id, array['super_admin','org_admin','qa_manager','qa_engineer']::public.user_role[])
))
with check (exists (
  select 1 from public.test_cases p
  where p.id = test_case_steps.test_case_id
    and public.has_org_role(p.organization_id, array['super_admin','org_admin','qa_manager','qa_engineer']::public.user_role[])
));

create policy rls_delete on public.test_case_steps
for delete to authenticated
using (exists (
  select 1 from public.test_cases p
  where p.id = test_case_steps.test_case_id
    and public.has_org_role(p.organization_id, array['super_admin','org_admin','qa_manager','qa_engineer']::public.user_role[])
));

create policy rls_select on public.test_case_requirements
for select to authenticated
using (exists (
  select 1 from public.test_cases p
  where p.id = test_case_requirements.test_case_id
    and p.organization_id in (select public.get_user_organization_ids(auth.uid()))
));

create policy rls_insert on public.test_case_requirements
for insert to authenticated
with check (exists (
  select 1
  from public.test_cases tc
  join public.requirements req
    on req.id = test_case_requirements.requirement_id
   and req.organization_id = tc.organization_id
  where tc.id = test_case_requirements.test_case_id
    and public.has_org_role(tc.organization_id, array['super_admin','org_admin','qa_manager','qa_engineer']::public.user_role[])
));

create policy rls_delete on public.test_case_requirements
for delete to authenticated
using (exists (
  select 1
  from public.test_cases tc
  join public.requirements req
    on req.id = test_case_requirements.requirement_id
   and req.organization_id = tc.organization_id
  where tc.id = test_case_requirements.test_case_id
    and public.has_org_role(tc.organization_id, array['super_admin','org_admin','qa_manager','qa_engineer']::public.user_role[])
));

create policy rls_select on public.test_suite_cases
for select to authenticated
using (exists (
  select 1 from public.test_suites p
  where p.id = test_suite_cases.test_suite_id
    and p.organization_id in (select public.get_user_organization_ids(auth.uid()))
));

create policy rls_insert on public.test_suite_cases
for insert to authenticated
with check (exists (
  select 1
  from public.test_suites s
  join public.test_cases tc
    on tc.id = test_suite_cases.test_case_id
   and tc.organization_id = s.organization_id
  where s.id = test_suite_cases.test_suite_id
    and public.has_org_role(s.organization_id, array['super_admin','org_admin','qa_manager','qa_engineer']::public.user_role[])
));

create policy rls_delete on public.test_suite_cases
for delete to authenticated
using (exists (
  select 1
  from public.test_suites s
  join public.test_cases tc
    on tc.id = test_suite_cases.test_case_id
   and tc.organization_id = s.organization_id
  where s.id = test_suite_cases.test_suite_id
    and public.has_org_role(s.organization_id, array['super_admin','org_admin','qa_manager','qa_engineer']::public.user_role[])
));

create or replace function public.enforce_rls_update_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb := to_jsonb(old);
  v_new jsonb := to_jsonb(new);
  v_key text;
  v_org uuid;
  v_roles public.user_role[];
begin
  if auth.uid() is null then
    return new;
  end if;

  foreach v_key in array array[
    'id','organization_id','test_case_id','test_run_id','test_suite_id',
    'test_execution_id','requirement_id','entity_type','entity_id','author_id'
  ]
  loop
    if v_old ? v_key and (v_old ->> v_key) is distinct from (v_new ->> v_key) then
      raise exception '% cannot be changed', v_key using errcode = '42501';
    end if;
  end loop;

  if tg_table_name in (
    'projects','milestones','requirements','test_cases','test_plans',
    'test_suites','releases','defects','test_runs'
  )
  and (v_old ->> 'deleted_at') is distinct from (v_new ->> 'deleted_at') then
    v_org := (v_new ->> 'organization_id')::uuid;
    v_roles := case
      when tg_table_name in ('projects','milestones')
        then array['super_admin','org_admin']::public.user_role[]
      when tg_table_name = 'requirements' and (v_old ->> 'deleted_at') is null
        then array['super_admin','org_admin']::public.user_role[]
      else array['super_admin','org_admin','qa_manager']::public.user_role[]
    end;

    if not public.has_org_role(v_org, v_roles) then
      raise exception 'Insufficient permissions to change deleted_at' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_rls_update_guard() from public, anon, authenticated;
grant execute on function public.enforce_rls_update_guard() to service_role;

do $$
declare
  r record;
begin
  for r in
    select unnest(array[
      'organizations','projects','requirements','test_cases','test_plans',
      'test_suites','milestones','releases','defects','test_runs',
      'test_executions','execution_steps','test_execution_steps','test_case_steps'
    ]) as table_name
  loop
    execute format('drop trigger if exists rls_update_guard on public.%I', r.table_name);
    execute format(
      'create trigger rls_update_guard before update on public.%I for each row execute function public.enforce_rls_update_guard()',
      r.table_name
    );
  end loop;
end;
$$;

commit;
