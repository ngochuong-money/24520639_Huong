import * as z from "zod/v4";

// Agent may only touch frontend TS/TSX/CSS: never .env, backend auth,
// package scripts, Git config or this approval policy.
export const sourcePathSchema = z
  .string()
  .min(1)
  .max(250)
  .regex(/^client\/src\/[a-zA-Z0-9_./-]+\.(tsx|ts|css)$/)
  .refine(
    (value) => !value.split("/").includes("..") && !value.split("/").some((part) => part.startsWith(".")),
    "Unauthorized source path."
  );

export const readSourceSchema = z.strictObject({
  file: sourcePathSchema,
});

export const patchSchema = z.strictObject({
  file: sourcePathSchema,
  // Hash of the source the agent read; a changed file makes the patch stale.
  expectedHash: z.string().regex(/^[a-f0-9]{64}$/),
  oldText: z.string().min(1).max(10000),
  newText: z.string().max(10000),
  reason: z.string().min(1).max(1000),
});

export type PatchInput = z.infer<typeof patchSchema>;
