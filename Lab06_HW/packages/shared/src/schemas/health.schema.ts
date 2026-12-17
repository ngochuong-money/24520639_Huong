import { z } from 'zod';

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('s3t-pulse-api'),
  timestamp: z.iso.datetime(),
});

export type HealthResponse = z.infer<
  typeof healthResponseSchema
>;
