import { z } from "zod";

import {
  toolResultSchema,
} from "./webmcp.schemas.js";

import type {
  WebMCPClient,
  WebMCPTool,
} from "./webmcp.types.js";

export class ToolError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

interface ToolOptions<
  I extends z.ZodType,
  O extends z.ZodType,
> {
  name: string;
  description: string;

  input: I;
  output: O;

  readOnly: boolean;
  untrustedContent?: boolean;

  handler: (
    input: z.output<I>,
    client?: WebMCPClient,
  ) => Promise<z.output<O>>;
}

export function defineTool<
  I extends z.ZodType,
  O extends z.ZodType,
>(
  options: ToolOptions<I, O>,
): WebMCPTool {
  const resultSchema =
    toolResultSchema(options.output);

  return {
    name: options.name,

    description: options.description,

    inputSchema: z.toJSONSchema(
      options.input,
    ),

    outputSchema: z.toJSONSchema(
      resultSchema,
    ),

    annotations: {
      readOnlyHint: options.readOnly,

      consequentialHint: !options.readOnly,

      untrustedContentHint:
        options.untrustedContent ?? false,
    },

    async execute(rawInput, client) {
      const parsed =
        options.input.safeParse(rawInput);

      if (!parsed.success) {
        return resultSchema.parse({
          success: false,

          error: {
            code: "INVALID_INPUT",
            message: "Invalid tool parameters",
          },
        });
      }

      try {
        client?.signal?.throwIfAborted();

        const result = await options.handler(
          parsed.data,
          client,
        );
        client?.signal?.throwIfAborted();

        return resultSchema.parse({
          success: true,
          data: result,
        });
      } catch (error) {
        return resultSchema.parse({
          success: false,

          error: {
            code:
              error instanceof ToolError
                ? error.code
                : "TOOL_FAILED",

            message:
              error instanceof ToolError
                ? error.message
                : "Unable to complete tool execution",
          },
        });
      }
    },
  };
}
