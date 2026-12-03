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