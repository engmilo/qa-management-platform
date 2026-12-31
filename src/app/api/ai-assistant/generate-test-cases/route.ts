import { NextRequest, NextResponse } from 'next/server';
import { isDemoUser, isSandboxUser, DEMO_BLOCKED_MESSAGE } from '@/lib/demo-account';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { checkRateLimit } from '@/lib/rate-limit';

interface ClaudeResponse {
  content?: Array<{ text: string }>;
  error?: { type: string; message: string };
}

async function callClaude(userMessage: string, systemPrompt: string): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not configured on the server.');
  const models = ['claude-sonnet-4-5-20250929', 'claude-haiku-4-5-20251001', 'claude-opus-4-1-20250805'];
  let lastError = '';
  for (const model of models) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: 8000, system: systemPrompt, messages: [{ role: 'user', content: userMessage }] }),
    });
    const data = (await res.json().catch(() => ({}))) as ClaudeResponse;
    if (res.ok) {
      const text = data?.content?.[0]?.text || '';
      if (text) return text;
      throw new Error('Claude returned no text.');
    }
    lastError = data?.error
      ? `${data.error.type || 'error'}: ${data.error.message || JSON.stringify(data.error)} (model ${model})`
      : `Claude API error: ${res.status} for model ${model}`;
    if (!/model|not found|not available|does not exist/i.test(lastError)) break;
  }
  throw new Error(lastError || 'Claude API error.');
}

interface GeneratedCase {
  title: string;
  description: string;
  preconditions: string;
  steps: Array<{ action: string; expected_result: string }>;
  priority: string;
  test_type: string;
  coverage_group?: string;
  category?: string;
}

function repairJson(raw: string): GeneratedCase[] {
  const start = raw.indexOf('[');
  const end = raw.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) throw new Error('Claude did not return a JSON array.');
  let s = raw.slice(start, end + 1);
  // Remove markdown fences if any slipped in
  s = s.replace(/```json|```/g, '');
  // Remove trailing commas before ] or }
  s = s.replace(/,\s*([\]}])/g, '$1');
  try {
    const v = JSON.parse(s);
    if (!Array.isArray(v)) throw new Error('Not an array');
    return v as GeneratedCase[];
  } catch {
    // Second try: strip control chars that break JSON strings (safe regex without literal null bytes)
    const s2 = s.replace(/[\u0000-\u001F\u007F-\u009F]+/g, ' ');
    const v2 = JSON.parse(s2);
    if (!Array.isArray(v2)) throw new Error('Not an array');
    return v2 as GeneratedCase[];
  }
}


type CoverageGroup = 'Happy' | 'Negative' | 'Edge' | 'Security';

function normalizeGroup(c: GeneratedCase): CoverageGroup {
  const raw = String(c.coverage_group || '').toLowerCase();
  if (raw.includes('security')) return 'Security';
  if (raw.includes('negative')) return 'Negative';
  if (raw.includes('edge')) return 'Edge';
  if (raw.includes('happy')) return 'Happy';
  const value = `${c.title} ${c.description} ${c.test_type}`.toLowerCase();
  if (/unauthor|permission|security|token|password|sensitive/.test(value)) return 'Security';
  if (/invalid|reject|missing|empty|expired|lockout|negative/.test(value)) return 'Negative';
  if (/boundary|maximum|minimum|limit|edge/.test(value)) return 'Edge';
  return 'Happy';
}

function fallbackCases(req: {
  title?: string | null;
  description?: string | null;
  acceptance_criteria?: string | null;
  acceptanceCriteria?: string | null;
}): GeneratedCase[] {
  const subject = String(req.title || 'the requirement').trim();
  const category = /checkout|payment|cart/i.test(subject)
    ? 'Checkout'
    : /login|auth|password|2fa/i.test(subject)
      ? 'Authentication'
      : /security|permission/i.test(subject)
        ? 'Security'
        : 'General';
  const make = (
    coverage_group: CoverageGroup,
    title: string,
    action: string,
    expected: string,
    priority: string,
    test_type: string
  ): GeneratedCase => ({
    title,
    description: action,
    preconditions: `The user can access ${subject}.`,
    steps: [
      { action: `Open the flow for ${subject}.`, expected_result: 'The flow loads with the correct initial state.' },
      { action, expected_result: expected },
      { action: 'Verify the final state and any saved data.', expected_result: 'The result is consistent after refresh.' },
    ],
    priority,
    test_type,
    coverage_group,
    category,
  });
  return [
    make('Happy', `Complete Primary Flow For ${subject}`, 'Complete the primary flow with valid data.', 'The flow completes successfully and shows confirmation.', 'critical', 'functional'),
    make('Happy', `Verify Acceptance Criteria For ${subject}`, 'Verify each acceptance criterion with valid data.', 'Every acceptance criterion is satisfied.', 'high', 'functional'),
    make('Happy', `Persist Completed Result For ${subject}`, 'Complete the flow, refresh, and reopen the result.', 'The completed result remains saved and accurate.', 'high', 'regression'),
    make('Negative', `Reject Missing Required Input For ${subject}`, 'Submit the flow with required input missing.', 'Validation blocks submission and identifies the missing input.', 'high', 'negative'),
    make('Negative', `Reject Invalid Input For ${subject}`, 'Submit invalid values in each validated field.', 'Invalid values are rejected without saving incorrect data.', 'high', 'negative'),
    make('Negative', `Recover From Interrupted Flow For ${subject}`, 'Interrupt the flow, retry, and complete it again.', 'Retry recovers safely without duplicate or partial data.', 'medium', 'negative'),
    make('Edge', `Verify Boundary Values For ${subject}`, 'Test minimum, maximum, and just-outside boundary values.', 'Boundary values behave according to the requirement.', 'high', 'edge'),
    make('Edge', `Handle Empty And Maximum Data For ${subject}`, 'Test empty data and the maximum supported data size.', 'The flow remains usable and shows clear feedback.', 'medium', 'edge'),
    make('Security', `Block Unauthorized Access For ${subject}`, 'Attempt access without the required permission or role.', 'Unauthorized access is blocked and no protected data is shown.', 'critical', 'security'),
    make('Security', `Protect Sensitive Data For ${subject}`, 'Inspect screens, messages, and saved output for sensitive data exposure.', 'Sensitive data is masked or omitted where required.', 'high', 'security'),
  ];
}

function coverageSummary(cases: Array<{ coverage_group: CoverageGroup; title: string; description: string }>) {
  const groups: Record<CoverageGroup, number> = { Happy: 0, Negative: 0, Edge: 0, Security: 0 };
  cases.forEach((c) => { groups[c.coverage_group] += 1; });
  const value = cases.map((c) => `${c.title} ${c.description}`).join(' ').toLowerCase();
  const gaps: string[] = [];
  if (groups.Happy === 0) gaps.push('Happy path coverage is missing.');
  if (groups.Negative === 0) gaps.push('Negative coverage is missing.');
  if (groups.Edge === 0) gaps.push('Edge coverage is missing.');
  if (groups.Security === 0) gaps.push('Security coverage is missing.');
  if (!/boundary|maximum|minimum|limit/.test(value)) gaps.push('Boundary values are not explicitly covered.');
  if (!/unauthor|permission|role|access/.test(value)) gaps.push('Permission and unauthorized access are not explicitly covered.');
  if (!/retry|recover|timeout|interrupt/.test(value)) gaps.push('Retry and recovery behavior are not explicitly covered.');
  return { groups, gaps };
}

export async function POST(req: NextRequest) {
  try {
    const supabase = createRouteSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
    }
    const sandbox = isSandboxUser(user);
    if (isDemoUser(user) && !sandbox) {
      return NextResponse.json({ error: DEMO_BLOCKED_MESSAGE }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const requestedOrgId = typeof body.organizationId === 'string' ? body.organizationId :
                           typeof body.organization_id === 'string' ? body.organization_id : null;

    // Resolve organization: use requested org if provided and user belongs to it,
    // otherwise fall back to first membership
    let organizationId: string;
    let userRole: string;
    if (requestedOrgId) {
      // Verify user belongs to the requested organization
      const { data: membership, error: membershipError } = await supabase
        .from('organization_members')
        .select('organization_id, role')
        .eq('user_id', user.id)
        .eq('organization_id', requestedOrgId)
        .maybeSingle();
      if (membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 });
      if (!membership?.organization_id) {
        return NextResponse.json(
          { error: 'Forbidden: You do not have access to the specified organization.' },
          { status: 403 }
        );
      }
      organizationId = membership.organization_id;
      userRole = membership.role;
    } else {
      // Fallback: use first membership
      const { data: membership, error: membershipError } = await supabase
        .from('organization_members')
        .select('organization_id, role')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle();
      if (membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 });
      if (!membership?.organization_id) {
        return NextResponse.json(
          { error: 'Forbidden: You do not belong to an active organization.' },
          { status: 403 }
        );
      }
      organizationId = membership.organization_id;
      userRole = membership.role;
    }

    if (userRole === 'viewer') {
      return NextResponse.json({ error: 'Viewers cannot generate test cases.' }, { status: 403 });
    }

    const sampleOnly = sandbox || body.sampleOnly === true;
    let sandboxRateLimited = false;
    let sandboxBudgetExceeded = false;
    if (!sampleOnly) {
      const rl = await checkRateLimit(`ai-generate:${user.id}`, sandbox ? 3 : 10, 60 * 60 * 1000);
      if (!rl.allowed && !sandbox) {
        return NextResponse.json(
          { error: 'Too many AI generation requests. Please try again later.' },
          { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
        );
      }
      sandboxRateLimited = sandbox && !rl.allowed;
      if (sandbox && !sandboxRateLimited) {
        const dailyLimit = Math.max(1, Number(process.env.SANDBOX_AI_DAILY_LIMIT || 20) || 20);
        const globalRl = await checkRateLimit('ai-generate:sandbox-global', dailyLimit, 24 * 60 * 60 * 1000);
        sandboxBudgetExceeded = !globalRl.allowed;
      }
    }
    const projectId = (body.projectId || body.project_id || '').toString().trim();
    const requirementId = (body.requirementId || body.requirement_id || '').toString().trim();

    if (!projectId) return NextResponse.json({ error: 'Select a project.' }, { status: 400 });
    if (!requirementId) return NextResponse.json({ error: 'Select a requirement.' }, { status: 400 });

    // Verify project belongs to user's organization
    const { data: projectRow, error: projErr } = await supabase
      .from('projects')
      .select('id, organization_id')
      .eq('id', projectId)
      .eq('organization_id', organizationId)
      .maybeSingle();

    if (projErr || !projectRow) {
      return NextResponse.json({ error: 'Project not found in your organization.' }, { status: 404 });
    }

    // Load requirement inside that verified project
    const { data: reqRow, error: reqErr } = await supabase
      .from('requirements')
      .select('*')
      .eq('id', requirementId)
      .eq('project_id', projectId)
      .maybeSingle();

    if (reqErr) return NextResponse.json({ error: `Could not load requirement: ${reqErr.message}` }, { status: 400 });
    if (!reqRow) return NextResponse.json({ error: 'Requirement not found in this project.' }, { status: 404 });

    // Find next case_key — TC-001, TC-002, ... — so Save never collides
    interface TestCaseKeyRow {
  case_key: string;
}

const { data: existing, error: existingError } = await supabase.from('test_cases').select('case_key').eq('project_id', projectId);
    if (existingError) return NextResponse.json({ error: 'Failed to fetch existing test case keys.' }, { status: 500 });
    let maxNum = 0;
    for (const r of (existing ?? []) as TestCaseKeyRow[]) {
      const m = String(r.case_key || '').match(/(\d+)\s*$/);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    }
    const nextNum = maxNum + 1;
    const nextCaseKey = `TC-${String(nextNum).padStart(3, '0')}`;

    const system = `You are a QA assistant. Return ONLY a JSON array, no markdown, no extra text, no code fences. Each item must be: {"title": string, "description": string, "preconditions": string, "steps": [{"action": string, "expected_result": string}], "priority": "low"|"medium"|"high"|"critical", "test_type": "functional"|"regression"|"smoke"|"negative"|"edge"|"security", "coverage_group": "Happy"|"Negative"|"Edge"|"Security", "category": "General"|"Authentication"|"Checkout"|"Payments"|"Search"|"Profile"|"Notifications"|"Security"}. Titles must be Title Case, unique, testable. Steps must be numbered logically, 3-5 steps each.`;

    interface RequirementRow {
  req_key?: string;
  title?: string;
  description?: string;
  acceptance_criteria?: string;
  acceptanceCriteria?: string;
}

    const userMsg = `Generate ${sandbox ? 'exactly 10' : '12-20'} test cases for complete coverage of this requirement. Distribution must include Happy, Negative, Edge, and Security groups${sandbox ? ': 3 Happy, 3 Negative, 2 Edge, 2 Security' : ''}.\n\nRequirement: ${reqRow.req_key || ''} — ${reqRow.title || ''}\nDescription: ${reqRow.description || ''}\nAcceptance Criteria: ${(reqRow as RequirementRow).acceptance_criteria || (reqRow as RequirementRow).acceptanceCriteria || ''}\n\nCover: happy path, invalid/negative, boundary/edge, empty, expired/lockout, resend/retry, cancel, timeout, permission/unauthorized access, and sensitive data where relevant. Keep each field concise: description 1 sentence, preconditions 1 sentence, each step action and expected_result 1 sentence, max 5 steps per case. Escape all double-quotes inside strings. Return ONLY JSON array.`;

    let cases: GeneratedCase[] = [];
    let source: 'live' | 'fallback' = 'live';
    try {
      if (sampleOnly || sandboxRateLimited || sandboxBudgetExceeded) throw new Error('Use fallback coverage.');
      let raw = await callClaude(userMsg, system);
      try {
        cases = repairJson(raw);
      } catch {
        const fixMsg = `Your previous output was invalid JSON and could not be parsed. Return ONLY a valid JSON array, no markdown, no extra text. Escape all quotes inside strings with \\\". Keep description to 1 sentence, preconditions to 1 sentence, steps to max 5, each action and expected_result to 1 sentence. No trailing commas.\n\nPrevious output (first 8000 chars): ${raw.slice(0, 8000)}`;
        raw = await callClaude(fixMsg, system);
        cases = repairJson(raw);
      }
      if (!Array.isArray(cases) || cases.length === 0) throw new Error('Claude returned no cases.');
    } catch {
      cases = fallbackCases(reqRow as RequirementRow);
      source = 'fallback';
    }

    interface CaseStep {
      action: string;
      expected_result: string;
    }

    const cleaned = cases.slice(0, 25).map((c: GeneratedCase, i: number) => ({
      title: String(c.title || `Test Case ${i + 1}`).trim(),
      description: String(c.description || '').trim(),
      preconditions: String(c.preconditions || '').trim(),
      steps: Array.isArray(c.steps)
        ? c.steps
            .map((s: CaseStep) => ({
              action: String(s.action || '').trim(),
              expected_result: String(s.expected_result || '').trim(),
            }))
            .filter((s) => s.action)
        : [],
      priority: ['low', 'medium', 'high', 'critical'].includes(String(c.priority || '').toLowerCase())
        ? String(c.priority).toLowerCase()
        : 'medium',
      test_type: ['functional', 'regression', 'integration', 'system', 'api', 'ui', 'performance', 'security', 'exploratory', 'uat'].includes(
        String(c.test_type || 'functional').toLowerCase()
      )
        ? String(c.test_type || 'functional').toLowerCase()
        : 'functional',
      coverage_group: normalizeGroup(c),
      category: ['General', 'Authentication', 'Checkout', 'Payments', 'Search', 'Profile', 'Notifications', 'Security'].includes(String(c.category || ''))
        ? String(c.category)
        : 'General',
      suggestedCaseKey: `TC-${String(nextNum + i).padStart(3, '0')}`,
    }));

    return NextResponse.json({
      cases: cleaned,
      source,
      coverage: coverageSummary(cleaned),
      nextCaseKey,
      requirement: { id: reqRow.id, req_key: reqRow.req_key, title: reqRow.title },
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Could not generate test cases.' },
      { status: 500 }
    );
  }
}
