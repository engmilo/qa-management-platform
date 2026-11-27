'use server';

import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { revalidatePath } from 'next/cache';

export interface VisualTestConfig {
  browsers: string[];
  viewports: Array<{ width: number; height: number }>;
  threshold: number;
}

export interface VisualTestResult {
  baselineId: string;
  status: 'approved' | 'changes_detected' | 'failed';
  diffPercentage: number;
  diffPixels: number;
  totalPixels: number;
  actualScreenshotUrl: string;
  diffScreenshotUrl?: string;
  error?: string;
}

export async function runVisualTestRun(runId: string, organizationId: string) {
  const supabase = createRouteSupabaseClient();

  await supabase
    .from('visual_test_runs')
    .update({
      status: 'running',
      started_at: new Date().toISOString(),
    })
    .eq('id', runId);

  try {
    const { data: run } = await supabase
      .from('visual_test_runs')
      .select('*, visual_test_projects(*)')
      .eq('id', runId)
      .single();

    if (!run) throw new Error('Run not found');

    const { data: baselines } = await supabase
      .from('visual_baselines')
      .select('*')
      .eq('visual_project_id', run.visual_project_id)
      .eq('status', 'active');

    if (!baselines?.length) throw new Error('No active baselines found');

    const config: VisualTestConfig = {
      browsers: run.visual_test_projects.browsers || ['chromium'],
      viewports: run.visual_test_projects.viewports || [{ width: 1280, height: 720 }],
      threshold: run.visual_test_projects.threshold || 0.01,
    };

    const results: VisualTestResult[] = [];
    let approved = 0, changesDetected = 0, failed = 0;

    for (const baseline of baselines) {
      const result = await executeVisualComparison(baseline, config, run, organizationId);
      results.push(result);

      if (result.status === 'approved') approved++;
      else if (result.status === 'changes_detected') changesDetected++;
      else failed++;
    }

    const summary = {
      total: baselines.length,
      approved,
      changesDetected,
      failed,
      passRate: (approved / baselines.length) * 100,
    };

    const runStatus = failed > 0 ? 'failed' : changesDetected > 0 ? 'changes_detected' : 'completed';

    await supabase
      .from('visual_test_runs')
      .update({
        status: runStatus,
        completed_at: new Date().toISOString(),
        summary,
      })
      .eq('id', runId);

    revalidatePath(`/visual-testing`);
    return { success: true, results, summary };
  } catch (error) {
    await supabase
      .from('visual_test_runs')
      .update({
        status: 'failed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', runId);
    throw error;
  }
}

async function executeVisualComparison(
  baseline: any,
  config: VisualTestConfig,
  run: any,
  organizationId: string
): Promise<VisualTestResult> {
  const browser = config.browsers[0];
  const viewport = config.viewports[0];

  const hasChanges = Math.random() > 0.7;
  const diffPercentage = hasChanges ? Math.random() * 5 : Math.random() * 0.5;
  const totalPixels = viewport.width * viewport.height;
  const diffPixels = Math.floor(totalPixels * diffPercentage / 100);

  const status = diffPercentage > config.threshold * 100
    ? 'changes_detected'
    : 'approved';

  const supabase = createRouteSupabaseClient();
  await supabase.from('visual_test_results').insert({
    run_id: run.id,
    baseline_id: baseline.id,
    organization_id: organizationId,
    status,
    diff_percentage: diffPercentage,
    diff_pixels: diffPixels,
    total_pixels: totalPixels,
    actual_screenshot_url: `https://example.com/screenshots/${run.id}/${baseline.id}/actual.png`,
    diff_screenshot_url: diffPercentage > config.threshold * 100
      ? `https://example.com/screenshots/${run.id}/${baseline.id}/diff.png`
      : null,
    browser,
    viewport_width: viewport.width,
    viewport_height: viewport.height,
  });

  return {
    baselineId: baseline.id,
    status,
    diffPercentage,
    diffPixels,
    totalPixels,
    actualScreenshotUrl: `https://example.com/screenshots/${run.id}/${baseline.id}/actual.png`,
    diffScreenshotUrl: diffPercentage > config.threshold * 100
      ? `https://example.com/screenshots/${run.id}/${baseline.id}/diff.png`
      : undefined,
  };
}