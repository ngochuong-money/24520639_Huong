import * as z from "zod/v4";

export const AUTHORIZED_DIRECTORIES = [
  ".",
  "client/src",
  "server/src",
  "mcp-server/src",
] as const;

export const auditInputSchema = z.strictObject({
  directory: z
    .enum(AUTHORIZED_DIRECTORIES)
    .describe("Authorized project directory to audit"),

  maxFindings: z
    .number()
    .int()
    .min(1)
    .max(100)
    .describe("Maximum number of findings to return (1-100)"),
});

export const findingSchema = z.strictObject({
  file: z.string(),
  line: z.number().int().positive(),
  rule: z.string(),
  severity: z.enum(["error", "warning"]),
  message: z.string(),
  evidence: z.string(),
});

export const auditOutputSchema = z.strictObject({
  status: z.enum(["completed", "error"]),
  tool: z.enum(["check_env_leaks", "audit_wcag_buttons"]),
  scannedFiles: z.number().int().nonnegative(),
  totalFindings: z.number().int().nonnegative(),
  truncated: z.boolean(),
  findings: z.array(findingSchema),
  message: z.string(),
});

export type AuditInput = z.infer<typeof auditInputSchema>;

export type AuditFinding = z.infer<typeof findingSchema>;

export type AuditOutput = z.infer<typeof auditOutputSchema>;

export type AuditToolName = AuditOutput["tool"];
