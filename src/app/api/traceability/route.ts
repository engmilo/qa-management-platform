import { NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';

interface RequirementRow {
  id: unknown;
  req_key?: unknown;
  code?: unknown;
  key?: unknown;
  title?: unknown;
  name?: unknown;
  project_id?: unknown;
  project_name?: unknown;
  [key: string]: unknown;
}

interface TestCaseRow {
  id: unknown;
  case_key?: unknown;
  key?: unknown;
  code?: unknown;
  title?: unknown;
  name?: unknown;
  [key: string]: unknown;
}

interface LinkRow {
  requirement_id: unknown;
  test_case_id: unknown;
  [key: string]: unknown;
}

interface DefectRow {
  id: unknown;
  requirement_id?: unknown;
  test_case_id?: unknown;
  defect_key?: unknown;
  key?: unknown;
  code?: unknown;
  summary?: unknown;
  title?: unknown;
  [key: string]: unknown;
}

interface ProjectRow {
  id: unknown;
  name?: unknown;
  title?: unknown;
  [key: string]: unknown;
}

export async function GET() {
  const supabase = createRouteSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [
    { data: reqs },
    { data: cases },
    { data: links },
    { data: defects },
    { data: projects },
  ] = await Promise.all([
    supabase.from('requirements').select('*'),
    supabase.from('test_cases').select('*'),
    // FIX1: link lives in JOIN table, not in test_cases.requirement_id
    supabase.from('test_case_requirements').select('*'),
    supabase.from('defects').select('*'),
    supabase.from('projects').select('*'),
  ]);

  const allReqs = (reqs ?? []) as RequirementRow[];
  const allCases = (cases ?? []) as TestCaseRow[];
  const allLinks = (links ?? []) as LinkRow[];
  const allDefects = (defects ?? []) as DefectRow[];
  const allProjects = (projects ?? []) as ProjectRow[];

  const caseById = new Map(allCases.map((c: TestCaseRow) => [String(c.id), c]));
  const projectById = new Map(allProjects.map((p: ProjectRow) => [String(p.id), p]));

  const rows = allReqs.map((req: RequirementRow) => {
    const reqId = String(req.id);
    // All test_case_ids linked to this requirement via join table
    const linkedCaseIds = allLinks
      .filter((l: LinkRow) => String(l.requirement_id) === reqId)
      .map((l: LinkRow) => String(l.test_case_id));
    const linkedCases = linkedCaseIds
      .map((id) => caseById.get(id))
      .filter((c): c is TestCaseRow => Boolean(c))
      .sort((a: TestCaseRow, b: TestCaseRow) => String(a.case_key ?? a.key ?? a.code ?? a.id).localeCompare(String(b.case_key ?? b.key ?? b.code ?? b.id), undefined, { numeric: true, sensitivity: 'base' }));
    const linkedSet = new Set(linkedCaseIds);

    // Defects: directly on requirement OR via a linked test case
    const linkedDefects = allDefects.filter((d: DefectRow) => {
      if (String(d.requirement_id ?? '') === reqId) return true;
      if (linkedSet.has(String(d.test_case_id ?? ''))) return true;
      return false;
    });

    const proj = projectById.get(String(req.project_id ?? ''));
    const project = proj?.name ?? proj?.title ?? req.project_name ?? 'General';

    return {
      id: req.id,
      code: req.req_key ?? req.code ?? req.key ?? req.id,
      title: req.title ?? req.name ?? '',
      project,
      projectId: req.project_id ?? null,
      testCases: linkedCases.length,
      testCaseList: linkedCases.map((c: TestCaseRow) => ({
        code: c.case_key ?? c.key ?? c.code ?? c.id,
        title: c.title ?? c.name ?? '',
      })),
      defects: linkedDefects.length,
      defectList: linkedDefects.map((d: DefectRow) => ({
        key: d.defect_key ?? d.key ?? d.code ?? d.id,
        summary: d.summary ?? d.title ?? '',
      })),
      coverage: linkedCases.length > 0 ? 'Covered' : 'Not Covered',
    };
  });

  const covered = rows.filter((r) => r.testCases > 0).length;
  const total = rows.length;
  const coveragePct = total > 0 ? Math.round((covered / total) * 100) : 0;
  return NextResponse.json({ rows, covered, total, coveragePct }, { headers: { 'Cache-Control': 'no-store' } });
}
