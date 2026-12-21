import { z } from "zod";
import { createAppealSchema, appealResponseSchema } from '@s3t/shared';

export const searchEvidenceSchema = z.strictObject({
  query: z.string().trim().min(1).max(100),

  limit: z.number().int().min(1).max(20),
});

export const telemetryQuerySchema = z.strictObject({
  reelId: z.string().regex(/^[a-f0-9]{24}$/),
});

export const timelineQuerySchema = z.strictObject({
  firstDossierId: z.string().regex(/^[a-f0-9]{24}$/),

  secondDossierId: z.string().regex(/^[a-f0-9]{24}$/),
});

export const footballQuerySchema = z.strictObject({});

export const appealSchema = createAppealSchema.omit({ clientRequestId: true });

export const evidenceResultSchema = z.strictObject({
  id: z.string(),
  title: z.string(),
  verificationStatus: z.string(),
});

export const evidenceSearchResultSchema = z.strictObject({
  results: z.array(evidenceResultSchema).max(20),

  untrustedContent: z.literal(true),
});

export const telemetryResultSchema = z.strictObject({
  reelId: z.string(),

  source: z.enum([
    "MEASURED",
    "SIMULATED",
    "UNAVAILABLE",
  ]),

  samples: z.array(
    z.strictObject({
      time: z.number().nonnegative(),
      recoil: z.number().nonnegative(),
    }),
  ).max(1000),
});

export const timelineResultSchema = z.strictObject({
  first: z.strictObject({
    id: z.string(),
    title: z.string(),
    createdAt: z.iso.datetime(),
    verificationStatus: z.string(),
  }),

  second: z.strictObject({
    id: z.string(),
    title: z.string(),
    createdAt: z.iso.datetime(),
    verificationStatus: z.string(),
  }),

  differenceHours: z.number().nonnegative(),

  untrustedContent: z.literal(true),
});

export const footballResultSchema = z.strictObject({
  season: z.string().nullable(),

  losingStreak: z.number().int().nonnegative().nullable(),

  position: z.number().int().positive().nullable(),

  totalTeams: z.number().int().positive().nullable(),

  secondFromBottom: z.boolean().nullable(),

  standingsDelta: z.number().int().nullable(),
});

export const appealResultSchema = appealResponseSchema;

export const toolErrorSchema = z.strictObject({
  success: z.literal(false),

  error: z.strictObject({
    code: z.string(),
    message: z.string(),
  }),
});

export function toolResultSchema<T extends z.ZodType>(
  data: T,
) {
  return z.discriminatedUnion("success", [
    z.strictObject({
      success: z.literal(true),
      data,
    }),

    toolErrorSchema,
  ]);
}
