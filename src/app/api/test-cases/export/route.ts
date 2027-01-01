import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';

interface TestCaseRow {
  case_key?: string;
  title?: string;
  test_type?: string;
  priority?: string;
  category?: string;
  automation_status?: string;
  status?: string;
  description?: string;
  preconditions?: string;
  estimate_minutes?: number;
  tags?: string[];
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const s = Array.isArray(value) ? value.join('; ') : String(value);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\n\r]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
  return safe;
}

// GET /api/test-cases/export?projectId=...&priority=...&type=...&status=...&search=...
// Returns CSV download. Same columns Import reads, so Export -> Import round-trips.
// Import reads: Key, Title, Type, Priority, Category, Automation, Description,
// Preconditions, Estimate (min), Tags. Status is included for humans —
// Import currently ignores it on re-import.
export async function GET(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const params = request.nextUrl.searchParams;
  const projectId = params.get('projectId') || params.get('project_id') || '';
  const priority = params.get('priority') || '';
  const type = params.get('type') || params.get('test_type') || '';
  const status = params.get('status') || '';
  const search = params.get('search') || params.get('q') || '';
  if (!projectId) return NextResponse.json({ error: 'Select a project.' }, { status: 400 });

  const { data: project, error: projectError } = await supabase
    .from('projects')
    .select('id, organization_id')
    .eq('id', projectId)
    .maybeSingle();
  if (projectError) return NextResponse.json({ error: 'Could not load project.' }, { status: 500 });
  if (!project) return NextResponse.json({ error: 'Project not found or access denied.' }, { status: 404 });

  const { data: membership, error: membershipError } = await supabase
    .from('organization_members')
    .select('role')
    .eq('organization_id', project.organization_id)
    .eq('user_id', user.id)
    .maybeSingle();
  if (membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 });
  if (!membership) return NextResponse.json({ error: 'No organization.' }, { status: 403 });
  if (membership.role === 'viewer') {
    return NextResponse.json({ error: 'Viewers cannot export test cases.' }, { status: 403 });
  }

  let query = supabase
    .from('test_cases')
    .select('*')
    .eq('project_id', project.id)
    .eq('organization_id', project.organization_id)
    .order('case_key', { ascending: true });
  if (priority && priority !== 'all') query = query.eq('priority', priority.toLowerCase());
  if (type && type !== 'all') query = query.eq('test_type', type.toLowerCase());
  if (status && status !== 'all') query = query.eq('status', status.toLowerCase());
  const safeSearch = search.replace(/[%_,()\\]/g, ' ').trim();
  if (safeSearch) query = query.or(`case_key.ilike.%${safeSearch}%,title.ilike.%${safeSearch}%`);

  const { data, error } = await query.limit(5000);
  if (error) return NextResponse.json({ error: 'Could not load test cases.' }, { status: 500 });

  const header = ['Key', 'Title', 'Type', 'Priority', 'Category', 'Automation', 'Status', 'Description', 'Preconditions', 'Estimate (min)', 'Tags'];
  const lines = [header.join(',')];
  for (const c of (data ?? []) as TestCaseRow[]) {
    lines.push([
      csvCell(c.case_key),
      csvCell(c.title),
      csvCell(c.test_type),
      csvCell(c.priority),
      csvCell(c.category),
      csvCell(c.automation_status),
      csvCell(c.status),
      csvCell(c.description),
      csvCell(c.preconditions),
      csvCell(c.estimate_minutes),
      csvCell(c.tags),
    ].join(','));
  }

  // BOM so Excel opens UTF-8 correctly
  const body = '﻿' + lines.join('\r\n');
  return new NextResponse(body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="test-cases.csv"',
      'Cache-Control': 'no-store',
    },
  });
}