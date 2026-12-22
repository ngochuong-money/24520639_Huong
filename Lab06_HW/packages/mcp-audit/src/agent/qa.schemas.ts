import { z } from "zod/v4";

export const MAX_AGENT_STEPS = 15;
export const MAX_TOOL_CALLS = 30;
export const MAX_RUNTIME_MS = 180_000;
export const MAX_OUTPUT_LENGTH = 20_000;

export const qaRequestSchema = z.strictObject({
  route: z.string()
    .max(200)
    .regex(/^\/(?!\/)[a-zA-Z0-9/_-]*$/),

  viewport: z.enum([
    "mobile",
    "tablet",
    "desktop",
  ]).default("desktop"),

  mode: z.enum([
    "audit",
    "propose",
  ]).default("audit"),
});

export type QARequest = z.infer<
  typeof qaRequestSchema
>;

export const patchProposalSchema = z.strictObject({
  proposalId: z.uuid(),
  file: z.string(),
  status: z.literal("PROPOSED"),
  diff: z.string(),
  approvalDigest: z.string()
    .regex(/^[a-f0-9]{64}$/),
});

export type PatchProposal = z.infer<
  typeof patchProposalSchema
>;

export interface QAFinding {
  tool: string;

  status:
    | "SUCCESS"
    | "FAILED"
    | "UNAVAILABLE"
    | "DENIED";

  output: string;
}
