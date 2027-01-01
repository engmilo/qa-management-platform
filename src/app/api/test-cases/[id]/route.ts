import { NextRequest, NextResponse } from 'next/server';
import { logAudit } from '@/lib/audit-log';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError, UUID_RE } from '@/lib/auth/require-org-permission';

interface TestCaseRow {
  id: string;
  organization_id: string;
  project_id?: string;
}

interface TestCaseStepRow {
  id: string;
  test_case_id: string;
  step_number: number;
  action: string;
  expected_result: string;
  status: string;
}

interface StepInput {
  action: string;
  expected: string;
  expectedResult?: string;
  expected_result?: string;
  status?: string;
}


export async function GET(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  void authError;
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Test case not found.' }, { status: 404 });
  const { data: tc, error } = await supabase.from('test_cases').select('*').eq('id', params.id).maybeSingle();
  if (error || !tc) return NextResponse.json({ error: 'Test case not found.' }, { status: 404 });
  const testCaseRow = tc as TestCaseRow;
  try { await requireOrgPermission(supabase, user.id, testCaseRow.organization_id, 'canViewReports'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const [{ data: steps }, { data: links }, { data: recent }, { data: project }] = await Promise.all([
    supabase.from('test_case_steps').select('*').eq('test_case_id', params.id).order('step_number'),
    supabase.from('test_case_requirements').select('requirement_id, requirements(req_key,title)').eq('test_case_id', params.id),
    supabase.from('test_executions').select('id,status,executed_at,test_runs(name)').eq('test_case_id', params.id).order('executed_at', { ascending: false }).limit(5),
    testCaseRow.project_id ? supabase.from('projects').select('id,name,key').eq('id', testCaseRow.project_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const requirements = (links ?? []).map((l: { requirement_id: string; requirements?: { req_key?: string; title?: string }[] }) => {
      const req = l.requirements?.[0];
      return { id: l.requirement_id, req_key: req?.req_key, title: req?.title };
    });
  return NextResponse.json({ testCase: tc, steps: steps ?? [], requirements, linkedRequirementIds: (links ?? []).map((l: { requirement_id: string }) => String(l.requirement_id)), recentExecutions: recent ?? [], project: project ?? null });
}

export async function PATCH(request: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Test case not found.' }, { status: 404 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const { data: tc, error } = await supabase.from('test_cases').select('id, organization_id, project_id').eq('id', params.id).maybeSingle();
  if (error || !tc) return NextResponse.json({ error: 'Test case not found.' }, { status: 404 });
  const testCaseRow = tc as TestCaseRow;
  try { await requireOrgPermission(supabase, user.id, testCaseRow.organization_id, 'canEditTestCase'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }

  const patch: Record<string, unknown> = {};
  if (typeof body.title === 'string' && body.title.trim()) patch.title = body.title.trim();
  if (typeof body.description === 'string') patch.description = body.description.trim() || null;
  if (typeof body.preconditions === 'string') patch.preconditions = body.preconditions.trim() || null;
  if (typeof body.category === 'string') patch.category = body.category.trim() || 'General';
  if (typeof body.priority === 'string') patch.priority = body.priority;
  const incomingType = body.test_type ?? body.testType ?? body.type ?? null;
  if (typeof incomingType === 'string') patch.test_type = incomingType;
  const incomingAutomation = body.automation_status ?? body.automationStatus ?? null;
  if (typeof incomingAutomation === 'string') patch.automation_status = incomingAutomation;
  if (typeof body.status === 'string') {
    const raw = body.status;
    const mapped = raw === 'review' ? 'in_review' : raw === 'deprecated' ? 'archived' : raw;
    if (['draft', 'in_review', 'ready', 'approved', 'archived'].includes(mapped)) patch.status = mapped;
  }
  if (typeof body.estimateMinutes === 'number') patch.estimate_minutes = body.estimateMinutes;
  if (typeof body.estimate_minutes === 'number') patch.estimate_minutes = body.estimate_minutes;
  if (typeof body.tags === 'string') patch.tags = body.tags.split(',').map((s: string) => s.trim()).filter(Boolean);
  if (Array.isArray(body.tags)) patch.tags = body.tags.filter((t): t is string => typeof t === 'string');
  const incomingProjectId = body.project_id ?? body.projectId ?? null;
  if (typeof incomingProjectId === 'string' && UUID_RE.test(incomingProjectId)) patch.project_id = incomingProjectId;
  if (typeof body.comment === 'string') patch.comment = body.comment;

  if (patch.project_id) {
    const { data: targetProject, error: targetProjectError } = await supabase
      .from('projects')
      .select('id')
      .eq('id', patch.project_id as string)
      .eq('organization_id', testCaseRow.organization_id)
      .maybeSingle();
    if (targetProjectError) {
      console.error('Could not validate target project:', targetProjectError.message);
      return NextResponse.json({ error: 'Could not validate target project.' }, { status: 500 });
    }
    if (!targetProject) return NextResponse.json({ error: 'Select a project from this organization.' }, { status: 400 });
  }
  const effectiveProjectId = (patch.project_id as string | undefined) ?? testCaseRow.project_id ?? null;

  if (Object.keys(patch).length) {
    const { error: updErr } = await supabase.from('test_cases').update(patch).eq('id', params.id);
    if (updErr) {
      const msg = updErr.message || '';
      if (msg.includes('comment')) {
        delete patch.comment;
        const retry = await supabase.from('test_cases').update(patch).eq('id', params.id);
        if (retry.error) return NextResponse.json({ error: retry.error.message }, { status: 400 });
      } else return NextResponse.json({ error: updErr.message }, { status: 400 });
    }
  }

  const incomingReqIds = body.linkedRequirementIds ?? body.requirementIds ?? null;
  let incomingLinkIds: string[] | null = null;
  if (Array.isArray(incomingReqIds)) {
    incomingLinkIds = [...new Set(incomingReqIds.filter((x): x is string => typeof x === 'string'))];
    if (incomingLinkIds.length) {
      // Validate before deleting anything so invalid IDs leave existing links (and steps) untouched.
      const { data: reqs, error: reqsErr } = await supabase.from('requirements').select('id').eq('project_id', effectiveProjectId).eq('organization_id', testCaseRow.organization_id).in('id', incomingLinkIds);
      if (reqsErr) {
        console.error('Could not validate linked requirements:', reqsErr.message);
        return NextResponse.json({ error: 'Could not validate linked requirements.' }, { status: 500 });
      }
      if ((reqs ?? []).length !== incomingLinkIds.length) return NextResponse.json({ error: 'Choose requirements from the same project.' }, { status: 400 });
    }
  }

  if (Array.isArray(body.steps)) {
    // Parse incoming steps (no IDs from client — match by position)
    const incomingSteps = (body.steps as StepInput[])
      .filter((s) => s && (String(s.action ?? '').trim() || String(s.expected ?? s.expectedResult ?? s.expected_result ?? '').trim() || String(s.status ?? '').trim()))
      .map((s, i) => ({
        step_number: i + 1,
        action: String(s.action ?? '').trim(),
        expected_result: String(s.expected ?? s.expectedResult ?? s.expected_result ?? '').trim(),
        status: ['passed', 'failed', 'not_run', 'blocked', 'retest'].includes(String(s.status ?? '')) ? String(s.status) : 'not_run',
      }));

    // Load existing steps with their IDs
    const { data: existingSteps, error: existingStepsErr } = await supabase
      .from('test_case_steps')
      .select('id, step_number, action, expected_result, status')
      .eq('test_case_id', params.id)
      .order('step_number');
    if (existingStepsErr) {
      console.error('Could not load existing test case steps before sync:', existingStepsErr.message);
      return NextResponse.json({ error: 'Could not load existing test case steps.' }, { status: 500 });
    }

    const existing = (existingSteps ?? []) as TestCaseStepRow[];
    const incomingCount = incomingSteps.length;
    const existingCount = existing.length;

    // Sync by position: update in place, insert extras, delete surplus
    // This preserves step IDs so test_execution_steps.test_case_step_id (ON DELETE SET NULL) stays linked
    for (let i = 0; i < incomingCount; i++) {
      const incoming = incomingSteps[i];
      const targetStepNumber = i + 1;

      if (i < existingCount) {
        // Update existing step in place (preserves ID)
        const existingStep = existing[i];
        if (existingStep.step_number !== targetStepNumber) {
          // Step number changed (reorder) — update step_number too
          const { error: upErr } = await supabase
            .from('test_case_steps')
            .update({
              step_number: targetStepNumber,
              action: incoming.action,
              expected_result: incoming.expected_result,
              status: incoming.status,
            })
            .eq('id', existingStep.id);
          if (upErr) {
            console.error('Failed to update test case step:', upErr.message);
            return NextResponse.json({ error: 'Could not update test case steps.' }, { status: 500 });
          }
        } else {
          // Same position — update content only
          const { error: upErr } = await supabase
            .from('test_case_steps')
            .update({
              action: incoming.action,
              expected_result: incoming.expected_result,
              status: incoming.status,
            })
            .eq('id', existingStep.id);
          if (upErr) {
            console.error('Failed to update test case step:', upErr.message);
            return NextResponse.json({ error: 'Could not update test case steps.' }, { status: 500 });
          }
        }
      } else {
        // Insert new step at the end
        const { error: insErr } = await supabase
          .from('test_case_steps')
          .insert({
            test_case_id: params.id,
            step_number: targetStepNumber,
            action: incoming.action,
            expected_result: incoming.expected_result,
            status: incoming.status,
          });
        if (insErr) {
          console.error('Failed to insert test case step:', insErr.message);
          return NextResponse.json({ error: 'Could not save test case steps.' }, { status: 500 });
        }
      }
    }

    // Delete surplus steps beyond the new count (only if we're reducing step count)
    if (existingCount > incomingCount) {
      const surplusIds = existing.slice(incomingCount).map((s) => s.id);
      if (surplusIds.length) {
        const { error: delErr } = await supabase
          .from('test_case_steps')
          .delete()
          .in('id', surplusIds);
        if (delErr) {
          console.error('Failed to delete surplus test case steps:', delErr.message);
          return NextResponse.json({ error: 'Could not update test case steps.' }, { status: 500 });
        }
      }
    }
  }

  if (incomingLinkIds) {
    const ids = incomingLinkIds;
    const { data: existingLinks, error: existingLinksErr } = await supabase.from('test_case_requirements').select('test_case_id, requirement_id').eq('test_case_id', params.id);
    if (existingLinksErr) {
      console.error('Could not load existing test case requirement links before replace:', existingLinksErr.message);
      return NextResponse.json({ error: 'Could not load existing requirement links.' }, { status: 500 });
    }
    const { error: delLinksErr } = await supabase.from('test_case_requirements').delete().eq('test_case_id', params.id);
    if (delLinksErr) {
      console.error('Could not delete existing test case requirement links:', delLinksErr.message);
      return NextResponse.json({ error: 'Could not update requirement links.' }, { status: 500 });
    }
    if (ids.length) {
      const { error: lErr } = await supabase.from('test_case_requirements').insert(ids.map((id) => ({ test_case_id: params.id, requirement_id: id })));
      if (lErr) {
        if (existingLinks && existingLinks.length) {
          const { error: restoreLinksErr } = await supabase.from('test_case_requirements').insert(existingLinks);
          if (restoreLinksErr) console.error('Failed to restore previous requirement links after failed save:', restoreLinksErr.message);
        }
        console.error('Could not save requirement links:', lErr.message);
        return NextResponse.json({ error: lErr.message }, { status: 500 });
      }
    }
  }

  const { data: updated } = await supabase.from('test_cases').select('*').eq('id', params.id).single();
  const { data: updatedSteps } = await supabase.from('test_case_steps').select('*').eq('test_case_id', params.id).order('step_number');
  return NextResponse.json({ ok: true, testCase: updated, steps: updatedSteps ?? [] });
}

export async function DELETE(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Test case not found.' }, { status: 404 });
  const { data: tc, error: tcError } = await supabase.from('test_cases').select('id, organization_id, title, case_key').eq('id', params.id).maybeSingle();
  if (tcError) return NextResponse.json({ error: 'Could not load test case.' }, { status: 500 });
  if (!tc) return NextResponse.json({ error: 'Test case not found.' }, { status: 404 });
  const testCaseRow = tc as TestCaseRow;
  try { await requireOrgPermission(supabase, user.id, testCaseRow.organization_id, 'canDeleteTestCase'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  // Trash: soft-delete unless ?permanent=true - same as Projects
  const { searchParams: __sp } = new URL(req.url);
  const __permanent = __sp.get('permanent') === 'true';
  if (!__permanent) {
    const { data: softDeleted, error: __softError } = await supabase
      .from('test_cases')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', params.id)
      .is('deleted_at', null)
      .select('id')
      .maybeSingle();
    if (__softError) return NextResponse.json({ error: __softError.message }, { status: 500 });
    if (!softDeleted) return NextResponse.json({ error: 'Test case not found or already in Trash.' }, { status: 404 });
    await logAudit(supabase, {
      organizationId: testCaseRow.organization_id,
      userId: user.id,
      userEmail: user.email,
      action: 'test_case.trash',
      entityType: 'test_case',
      entityId: params.id,
      entityName: tc.title ?? tc.case_key ?? '',
      details: {},
    });
    return NextResponse.json({ deleted: true, trashed: true });
  }
  // Permanent delete: remove child rows only here, never on trash.
  const { error: delStepsErr } = await supabase.from('test_case_steps').delete().eq('test_case_id', params.id);
  if (delStepsErr) {
    console.error('Could not delete test case steps:', delStepsErr.message);
    return NextResponse.json({ error: 'Could not permanently delete test case steps.' }, { status: 500 });
  }
  const { error: delLinksErr } = await supabase.from('test_case_requirements').delete().eq('test_case_id', params.id);
  if (delLinksErr) {
    console.error('Could not delete test case requirement links:', delLinksErr.message);
    return NextResponse.json({ error: 'Could not permanently delete test case requirement links.' }, { status: 500 });
  }
  const { error: delExecsErr } = await supabase.from('test_executions').delete().eq('test_case_id', params.id);
  if (delExecsErr) {
    console.error('Could not delete test case executions:', delExecsErr.message);
    return NextResponse.json({ error: 'Could not permanently delete test case executions.' }, { status: 500 });
  }

  const { data: __existing, error: existingError } = await supabase.from('test_cases').select('*').eq('id', params.id).maybeSingle();
  if (existingError) return NextResponse.json({ error: 'Could not load test case for audit.' }, { status: 500 });
  const { data: deleted, error } = await supabase.from('test_cases').delete().eq('id', params.id).select('id').maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!deleted) return NextResponse.json({ error: 'Test case not found.' }, { status: 404 });
  await logAudit(supabase, {
    organizationId: ( __existing as any)?.organization_id,
    userId: user.id,
    userEmail: user.email,
    action: 'test_case.delete_permanent',
    entityType: 'test_case',
    entityId: params.id,
    entityName: (__existing as any)?.title ?? (__existing as any)?.name ?? (__existing as any)?.summary ?? '',
    details: {},
  });
  return NextResponse.json({ deleted: true });
}