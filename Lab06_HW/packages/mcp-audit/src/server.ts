import {
  McpServer,
} from "@modelcontextprotocol/server";

import * as z from "zod/v4";

import {
  scanInputSchema,
  scanOutputSchema,
  auditInputSchema,
  auditOutputSchema,
  patchInputSchema,
  patchOutputSchema,
} from "./schemas.js";

import {
  scanEnvSecrets,
} from "./tools/scan-env-secrets.js";

import {
  auditWcagRoute,
} from "./tools/audit-wcag-route.js";

import {
  createPatchService,
} from "./tools/propose-a11y-patch.js";

import {
  AuditError,
} from "./security/filesystem.js";

interface ServerOptions {
  root: string;
  baseUrl: string;
  approvalDirectory: string;
  allowWrites: boolean;
  remoteReadOnly?: boolean;
  signal?: AbortSignal;
}

async function toolResult<
  T extends Record<string, unknown>,
>(
  schema: z.ZodType<T>,

  execute: () => Promise<T>,
) {
  try {
    const result = schema.parse(
      await execute(),
    );

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(result),
        },
      ],

      structuredContent: result,
    };
  } catch (error) {
    const failure = {
      code:
        error instanceof AuditError
          ? error.code
          : "TOOL_FAILED",

      message:
        error instanceof AuditError
          ? error.message
          : "Tool execution failed safely",
    };

    return {
      isError: true,

      content: [
        {
          type: "text" as const,
          text: JSON.stringify(failure),
        },
      ],
    };
  }
}

export function createAuditServer(
  options: ServerOptions,
) {
  const server = new McpServer(
    {
      name: "s3t-pulse-audit",

      version: "1.0.0",
    },

    {
      maxToolInputElements: 1000,
    },
  );

  const patches = createPatchService(
    options.root,
    options.approvalDirectory,
    options.allowWrites,
  );

  server.registerTool(
    "scan_env_secrets",

    {
      description:
        "Inspect permitted source files for exposed credentials. Never return secret values.",

      inputSchema: scanInputSchema,

      outputSchema: scanOutputSchema,

      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },

    async input =>
      toolResult(
        scanOutputSchema,

        () => scanEnvSecrets(
          options.root,
          input.scope, options.signal,
        ),
      ),
  );

  server.registerTool(
    "audit_wcag_route",

    {
      description:
        "Inspect accessibility violations on a configured local application route.",

      inputSchema: auditInputSchema,

      outputSchema: auditOutputSchema,

      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
    },

    async input =>
      toolResult(
        auditOutputSchema,

        () => auditWcagRoute(
          options.baseUrl,
          input, options.signal,
        ),
      ),
  );

  if (!options.remoteReadOnly) {
  server.registerTool(
    "propose_a11y_patch",

    {
      description:
        "Generate an accessibility patch. Applying it requires explicit external human approval.",

      inputSchema: patchInputSchema,

      outputSchema: patchOutputSchema,

      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: false,
        openWorldHint: false,
      },
    },

    async input =>
      toolResult(
        patchOutputSchema,

        () =>
          input.action === "propose"
            ? patches.propose(input)
            : patches.apply(
                input.proposalId,
              ),
      ),
  );
  }

  return server;
}
