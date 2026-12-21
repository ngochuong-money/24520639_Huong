import * as z from "zod/v4";

export const scanInputSchema = z.strictObject({
  scope: z.enum([
    "frontend",
    "backend",
    "shared",
    "all",
  ]).default("frontend"),
});

export const secretFindingSchema = z.strictObject({
  file: z.string(),
  line: z.number().int().positive(),
  rule: z.string(),
  severity: z.enum(["HIGH", "MEDIUM"]),
  evidence: z.literal("[REDACTED]"),
});

export const scanOutputSchema = z.strictObject({
  scannedFiles: z.number().int().nonnegative(),
  findings: z.array(secretFindingSchema),
  truncated: z.boolean(),
});

export const auditInputSchema = z.strictObject({
  route: z.string()
    .min(1)
    .max(300)
    .regex(/^\/(?!\/)(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]*(?:\.html)?$/),

  viewport: z.enum([
    "mobile",
    "tablet",
    "desktop",
  ]).default("desktop"),
});

export const auditOutputSchema = z.strictObject({
  route: z.string(),

  passed: z.boolean(),

  violations: z.array(
    z.strictObject({
      id: z.string(),

      impact: z.string().nullable(),

      description: z.string(),

      helpUrl: z.url(),

      targets: z.array(z.string()),
    }),
  ),

  incompleteChecks: z.number().int().nonnegative(),
});

export const patchInputSchema = z.discriminatedUnion(
  "action",
  [
    z.strictObject({
      action: z.literal("propose"),

      file: z.string().min(1).max(250),

      original: z.string().min(1).max(4000),

      replacement: z.string().min(1).max(4000),
    }),

    z.strictObject({
      action: z.literal("apply"),

      proposalId: z.uuid(),
    }),
  ],
);

export const patchOutputSchema = z.strictObject({
  proposalId: z.uuid(),

  file: z.string(),

  status: z.enum([
    "PROPOSED",
    "APPLIED",
  ]),

  diff: z.string(),
  approvalDigest: z.string().regex(/^[a-f0-9]{64}$/),
});

export const errorSchema = z.strictObject({
  code: z.string(),
  message: z.string(),
});
