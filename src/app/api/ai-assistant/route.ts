import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { isDemoUser, isSandboxUser, DEMO_BLOCKED_MESSAGE } from '@/lib/demo-account';
import { checkRateLimit } from '@/lib/rate-limit';

interface MembershipWithOrg {
  organization_id: string;
  organizations?: { name: string }[] | null;
}

interface DefectRow {
  defect_key: string;
  summary: string;
  status: string;
  severity: string;
  priority: string;
}

interface TestRunRow {
  name: string;
  status: string;
}

async function callClaudeLive(userMessage: string, systemPrompt: string): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY is not configured on the server. Add it to .env.local and Vercel, then restart.');
  }

  const models = ['claude-sonnet-4-5-20250929', 'claude-haiku-4-5-20251001', 'claude-opus-4-1-20250805'];
  let lastError = '';

  for (const model of models) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model,
        max_tokens: 8000,
        system: systemPrompt,
        messages: [{ role: 'user', content: userMessage }],
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      const text = data?.content?.[0]?.text || '';
      if (!text) throw new Error('Claude returned no text.');
      return text;
    }

    lastError = data?.error
      ? `${data.error.type || 'error'}: ${data.error.message || JSON.stringify(data.error)} (model ${model}, status ${res.status})`
      : `Claude API error: ${res.status} for model ${model}`;

    // Only fallback on model-not-found / not-available errors
    if (!/model|not found|not available|does not exist/i.test(lastError)) break;
  }

  throw new Error(lastError || 'Claude API error.');
}

async function callClaude(userMessage: string, systemPrompt: string, fallback?: string): Promise<string> {
  try {
    return await callClaudeLive(userMessage, systemPrompt);
  } catch (e) {
    if (fallback) return fallback;
    throw e;
  }
}

function getSystemPrompt(orgName: string): string {
  return `You are a QA assistant inside the QA Management Platform${orgName ? ` for ${orgName}` : ''}.
Help with test cases, test plans, test runs summaries, and defect drafts.
Be concrete, structured, and testable. Use Title Case for statuses/priorities.
For test cases always include: Title, Preconditions, Steps (numbered), Expected Result.
Never invent defect IDs, test run names, or requirement keys that were not given to you.`;
}

export async function POST(req: NextRequest) {
  try {
    const supabase = createRouteSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    const sandbox = isSandboxUser(user);
    if (isDemoUser(user) && !sandbox) {
      return NextResponse.json({ error: DEMO_BLOCKED_MESSAGE }, { status: 403 });
    }

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const requestedOrgId = typeof body.organizationId === 'string' ? body.organizationId : 
                           typeof body.organization_id === 'string' ? body.organization_id : null;

    // Resolve organization: use requested org if provided and user belongs to it,
    // otherwise fall back to first membership
    let organizationId: string;
    let orgName: string;
    if (requestedOrgId) {
      // Verify user belongs to the requested organization
      const { data: membership, error: membershipError } = await supabase
        .from('organization_members')
        .select('organization_id, organizations(name)')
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
      orgName = (membership as MembershipWithOrg).organizations?.[0]?.name || '';
    } else {
      // Fallback: use first membership
      const { data: membership, error: membershipError } = await supabase
        .from('organization_members')
        .select('organization_id, organizations(name)')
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
      orgName = (membership as MembershipWithOrg).organizations?.[0]?.name || '';
    }

    const rl = await checkRateLimit(`ai-assistant:${user.id}`, sandbox ? 5 : 30, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many AI requests. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
      );
    }

    const rawMessage = (body.message ?? body.prompt ?? '').toString().trim();

    if (!rawMessage) {
      return NextResponse.json({ error: 'Message is required.' }, { status: 400 });
    }

    if (rawMessage.length > 4000) {
      return NextResponse.json({ error: 'Message too long (max 4000 characters).' }, { status: 400 });
    }

    const q = rawMessage.toLowerCase();
    const systemPrompt = getSystemPrompt(orgName);

    // Summarize defects — isolated strictly to the user's organization
    if (q.includes('defect')) {
      const { data: defects, error: defectsError } = await supabase
        .from('defects')
        .select('defect_key, summary, status, severity, priority')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false })
        .limit(10);
      if (defectsError) return NextResponse.json({ error: 'Failed to fetch defects.' }, { status: 500 });

      const list = (defects ?? []) as DefectRow[];
      const context =
        list
          .map(
            (d) =>
              `- ${d.defect_key} — ${d.summary} [status=${d.status} severity=${d.severity} priority=${d.priority}]`
          )
          .join('\n') || 'No defects found.';

      const reply = await callClaude(
        `Summarize these open defects for this week. Group by severity, call out Critical/High first, suggest what to fix/retest first.\n\nDefects (real data from DB):\n${context}\n\nUser request: ${rawMessage}`,
        systemPrompt,
        `Open defects summary\n\n${context}\n\nFix and retest Critical/High defects first, then verify linked test cases before closing.`
      );
      return NextResponse.json({ reply });
    }

    // Summarize runs — isolated strictly to the user's organization
    if (q.includes('run') || q.includes('result')) {
      const { data: runs, error: runsError } = await supabase
        .from('test_runs')
        .select('name, status')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false })
        .limit(10);
      if (runsError) return NextResponse.json({ error: 'Failed to fetch test runs.' }, { status: 500 });

      const list = (runs ?? []) as TestRunRow[];
      const context =
        list.map((r) => `- ${r.name} — ${r.status}`).join('\n') || 'No test runs found.';

      const reply = await callClaude(
        `Summarize these test runs. Total, how many Completed, recent trend, what to do next.\n\nTest Runs (real data from DB):\n${context}\n\nUser request: ${rawMessage}`,
        systemPrompt,
        `Test runs summary\n\n${context}\n\nReview failed or blocked runs first, link defects to failed executions, then rerun the affected suite.`
      );
      return NextResponse.json({ reply });
    }

    // Everything else — direct Claude call with QA system instructions
    const reply = await callClaude(rawMessage, systemPrompt, `Structured QA draft for: ${rawMessage}\n\n1. Happy path: complete the primary flow with valid data.\n2. Negative: reject missing and invalid input.\n3. Edge: verify boundary, empty, and maximum values.\n4. Security: block unauthorized access and protect sensitive data.\n\nUse Generate Test Cases from a Requirement above to create grouped, reviewable cases.`);
    return NextResponse.json({ reply });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Could not generate reply.' },
      { status: 500 }
    );
  }
}
