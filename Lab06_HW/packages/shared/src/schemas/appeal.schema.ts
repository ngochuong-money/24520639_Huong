import { z } from "zod";

export const createAppealSchema = z.strictObject({
  clientRequestId: z.uuid(),

  title: z.string().trim().min(5).max(150),

  message: z.string().trim().min(20).max(2000),
});

export const appealResponseSchema = z.strictObject({
  id: z.string(),

  status: z.literal("DRAFT"),

  clientRequestId: z.uuid(),
});
