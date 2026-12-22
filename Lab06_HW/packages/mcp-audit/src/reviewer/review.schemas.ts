import { z } from "zod/v4";

export const routeEvidenceSchema = z.strictObject({
  route: z.enum(["/","/justice","/justice/reels","/justice/dossiers","/football","/football/standings","/football/reactions"]),

  accessibilityViolations: z.array(
    z.strictObject({
      id: z.string().regex(/^[a-z0-9-]{1,100}$/),
      impact: z.enum(["minor","moderate","serious","critical"]).nullable(),
      count: z.number().int().nonnegative(),
    }),
  ).max(200),

  accessibilitySnapshot: z.string().max(20000),

  consoleErrorCount: z.number().int().nonnegative(),

  failedRequestCount: z.number().int().nonnegative(),

  horizontalOverflow: z.number().nonnegative(),

  performance: z.strictObject({
    lcpMs: z.number().nonnegative().nullable(),
    cls: z.number().nonnegative().nullable(),
    inpMs: z.number().nonnegative().nullable(),
    traceFile: z.string().regex(/^[a-z0-9-]+-trace\.json$/).nullable(),
  }),
});

export const reviewEvidenceSchema = z.strictObject({
  commit: z.string().regex(/^[a-f0-9]{40}$/),

  routes: z.array(
    routeEvidenceSchema,
  ).max(20),

  unavailable: z.array(z.string().max(200)).max(30),
});

export type ReviewEvidence = z.infer<
  typeof reviewEvidenceSchema
>;
