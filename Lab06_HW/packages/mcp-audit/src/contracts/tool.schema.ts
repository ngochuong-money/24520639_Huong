import { z } from 'zod';

export const auditFindingSchema = z.strictObject({
  code: z.string().min(1),

  severity: z.enum([
    'info',
    'warning',
    'error',
  ]),

  message: z.string().min(1),

  location: z.string().optional(),
});

export type AuditFinding = z.infer<
  typeof auditFindingSchema
>;

export const auditResultSchema = z.strictObject({
  success: z.boolean(),

  findings: z.array(auditFindingSchema),
});

export type AuditResult = z.infer<
  typeof auditResultSchema
>;
