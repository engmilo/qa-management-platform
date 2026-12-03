import { z } from 'zod';

export const defectSeverities = ['trivial', 'minor', 'major', 'critical', 'blocker'] as const;
export const defectPriorities = ['low', 'medium', 'high', 'critical'] as const;

// Fallback to defaults on invalid value, same as old manual checks
const severitySchema = z.string().optional().transform((val) => {
  if (val && (defectSeverities as readonly string[]).includes(val)) {
    return val as (typeof defectSeverities)[number];
  }
  return 'major' as const;
});

const prioritySchema = z.string().optional().transform((val) => {
  if (val && (defectPriorities as readonly string[]).includes(val)) {
    return val as (typeof defectPriorities)[number];
  }
  return 'medium' as const;
});

export const createDefectSchema = z.object({
  projectId: z.string().min(1, 'Project is required.'),
  summary: z.string().trim().min(1, 'Summary is required.'),
  defectKey: z.string().trim().transform((s) => s.toUpperCase()).optional(),
  severity: severitySchema,
  priority: prioritySchema,
  description: z.string().trim().optional(),
  environment: z.string().trim().optional(),
  stepsToReproduce: z.string().trim().optional(),
  expectedResult: z.string().trim().optional(),
  actualResult: z.string().trim().optional(),
  testCaseId: z.string().optional(),
  testExecutionId: z.string().optional(),
  assignedTo: z.string().optional(),
});

export type CreateDefectInput = z.infer<typeof createDefectSchema>;

// --- Test Runs ---

export const testRunExecutionStatusMap = {
  passed: 'passed',
  pass: 'passed',
  failed: 'failed',
  fail: 'failed',
  blocked: 'blocked',
  block: 'blocked',
  not_run: 'not_run',
  notrun: 'not_run',
  retest: 'retest',
  not_applicable: 'not_applicable',
  skipped: 'not_applicable',
  skip: 'not_applicable',
} as const;

export type TestRunExecutionStatus = (typeof testRunExecutionStatusMap)[keyof typeof testRunExecutionStatusMap];

export function normalizeExecutionStatus(raw: string): TestRunExecutionStatus {
  return (testRunExecutionStatusMap[raw as keyof typeof testRunExecutionStatusMap] ?? 'not_run') as TestRunExecutionStatus;
}

export const updateTestRunSchema = z.object({
  test_case_id: z.string().optional(),
  execution_id: z.string().optional(),
  status: z.string().optional(),
  result: z.string().optional(),
  name: z.string().optional(),
  description: z.string().optional(),
  configuration: z.string().optional(),
  assignedTo: z.string().optional(),
}).passthrough();

export type UpdateTestRunInput = z.infer<typeof updateTestRunSchema>;

// --- Test Suites / Cases ---

export const addTestSuiteCaseSchema = z.object({
  testCaseId: z.string().optional(),
  test_case_id: z.string().optional(),
  caseId: z.string().optional(),
}).passthrough();

export type AddTestSuiteCaseInput = z.infer<typeof addTestSuiteCaseSchema>;

// --- Test Suites ---

export const updateTestSuiteSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
}).passthrough();

export type UpdateTestSuiteInput = z.infer<typeof updateTestSuiteSchema>;