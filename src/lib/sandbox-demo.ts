import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

const DEMO_ORGANIZATION_ID = 'd1000000-0000-4000-8000-000000000001';
const SANDBOX_TTL_MS = 24 * 60 * 60 * 1000;

type Row = Record<string, unknown>;

const ID_FIELDS = [
  'project_id',
  'release_id',
  'test_plan_id',
  'test_case_id',
  'requirement_id',
  'test_suite_id',
  'test_run_id',
  'test_execution_id',
  'entity_id',
  'parent_id',
] as const;

const USER_FIELDS = [
  'owner_id',
  'author_id',
  'assigned_to',
  'reporter_id',
  'tester_id',
  'created_by',
  'updated_by',
  'resolved_by',
  'verified_by',
] as const;

export interface SandboxDemoCredentials {
  email: string;
  password: string;
  userId: string;
  organizationId: string;
}

async function fetchRows(
  service: SupabaseClient,
  table: string,
  column: string,
  values: string[]
): Promise<Row[]> {
  if (values.length === 0) return [];
  const { data, error } = await service.from(table).select('*').in(column, values);
  if (error) throw new Error(`Could not read demo ${table}: ${error.message}`);
  return (data ?? []) as Row[];
}

function originalIds(rows: Row[]): string[] {
  return rows
    .map((row) => row.id)
    .filter((id): id is string => typeof id === 'string');
}

async function cloneDemoWorkspace(
  service: SupabaseClient,
  organizationId: string,
  userId: string,
  email: string
): Promise<void> {
  const idMap = new Map<string, string>([[DEMO_ORGANIZATION_ID, organizationId]]);

  async function insertClones(table: string, rows: Row[]): Promise<Row[]> {
    if (rows.length === 0) return rows;
    for (const row of rows) {
      if (typeof row.id === 'string' && !idMap.has(row.id)) {
        idMap.set(row.id, randomUUID());
      }
    }
    const clones = rows.map((row) => {
      const next: Row = { ...row };
      delete next.created_at;
      delete next.updated_at;
      if ('deleted_at' in next) next.deleted_at = null;
      if (typeof next.id === 'string') next.id = idMap.get(next.id) ?? next.id;
      if ('organization_id' in next) next.organization_id = organizationId;
      for (const field of ID_FIELDS) {
        const value = next[field];
        if (typeof value === 'string' && idMap.has(value)) next[field] = idMap.get(value);
      }
      for (const field of USER_FIELDS) {
        if (field in next && next[field] !== null) next[field] = userId;
      }
      if ('author_name' in next) next.author_name = 'Sandbox User';
      if ('author_email' in next) next.author_email = email;
      return next;
    });
    const { error } = await service.from(table).insert(clones);
    if (error) throw new Error(`Could not clone demo ${table}: ${error.message}`);
    return rows;
  }

  async function cloneOrganizationTable(table: string): Promise<Row[]> {
    const rows = await fetchRows(service, table, 'organization_id', [DEMO_ORGANIZATION_ID]);
    return insertClones(table, rows);
  }

  const projects = await cloneOrganizationTable('projects');
  if (projects.length === 0) throw new Error('Demo Workspace seed was not found.');
  await cloneOrganizationTable('releases');
  await cloneOrganizationTable('milestones');
  await cloneOrganizationTable('requirements');
  const testCases = await cloneOrganizationTable('test_cases');
  const testCaseIds = originalIds(testCases);
  await insertClones(
    'test_case_steps',
    await fetchRows(service, 'test_case_steps', 'test_case_id', testCaseIds)
  );
  await insertClones(
    'test_case_requirements',
    await fetchRows(service, 'test_case_requirements', 'test_case_id', testCaseIds)
  );
  await cloneOrganizationTable('test_plans');
  const testSuites = await cloneOrganizationTable('test_suites');
  await insertClones(
    'test_suite_cases',
    await fetchRows(service, 'test_suite_cases', 'test_suite_id', originalIds(testSuites))
  );
  await cloneOrganizationTable('test_runs');
  await cloneOrganizationTable('test_executions');
  await cloneOrganizationTable('defects');
  await insertClones(
    'comments',
    await fetchRows(service, 'comments', 'entity_id', [...idMap.keys()])
  );
}

async function cleanupExpiredSandboxes(service: SupabaseClient): Promise<void> {
  const cutoff = new Date(Date.now() - SANDBOX_TTL_MS).toISOString();
  await service
    .from('comments')
    .delete()
    .like('author_email', 'sandbox+%@anonmilo.org')
    .lt('created_at', cutoff);

  const { data: organizations } = await service
    .from('organizations')
    .select('id')
    .like('slug', 'sandbox-%')
    .lt('created_at', cutoff)
    .limit(10);

  for (const organization of (organizations ?? []) as Array<{ id: string }>) {
    const { data: members } = await service
      .from('organization_members')
      .select('user_id')
      .eq('organization_id', organization.id);
    const { error } = await service.from('organizations').delete().eq('id', organization.id);
    if (error) continue;
    for (const member of (members ?? []) as Array<{ user_id: string }>) {
      await service.from('profiles').delete().eq('id', member.user_id);
      await service.auth.admin.deleteUser(member.user_id);
    }
  }
}

export async function createSandboxDemo(
  service: SupabaseClient
): Promise<SandboxDemoCredentials> {
  await cleanupExpiredSandboxes(service).catch(() => undefined);

  const sandboxId = randomUUID();
  const email = `sandbox+${sandboxId}@anonmilo.org`;
  const password = `${randomUUID()}-${randomUUID()}Aa1!`;
  const { data: created, error: createError } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: 'Sandbox User',
      sandbox: true,
      sandbox_created_at: new Date().toISOString(),
    },
  });
  if (createError || !created.user) {
    throw new Error(createError?.message || 'Could not create sandbox user.');
  }

  const userId = created.user.id;
  let organizationId: string | null = null;
  try {
    const { error: profileError } = await service.from('profiles').upsert(
      { id: userId, email, full_name: 'Sandbox User' },
      { onConflict: 'id' }
    );
    if (profileError) throw new Error(profileError.message);

    const { data: organization, error: organizationError } = await service
      .from('organizations')
      .insert({ name: 'Sandbox Demo Workspace', slug: `sandbox-${sandboxId}`, plan: 'free' })
      .select('id')
      .single();
    if (organizationError || !organization) {
      throw new Error(organizationError?.message || 'Could not create sandbox workspace.');
    }
    organizationId = organization.id as string;

    const { error: membershipError } = await service.from('organization_members').insert({
      organization_id: organizationId,
      user_id: userId,
      role: 'qa_manager',
    });
    if (membershipError) throw new Error(membershipError.message);

    await cloneDemoWorkspace(service, organizationId, userId, email);
    return { email, password, userId, organizationId };
  } catch (error) {
    if (organizationId) {
      await service.from('organizations').delete().eq('id', organizationId);
    }
    await service.from('profiles').delete().eq('id', userId);
    await service.auth.admin.deleteUser(userId);
    throw error;
  }
}
