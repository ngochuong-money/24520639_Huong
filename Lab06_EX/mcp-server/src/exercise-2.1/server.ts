import { McpServer } from "@modelcontextprotocol/server";

import { auditInputSchema, auditOutputSchema } from "./schemas/audit.schema.js";

import { checkEnvLeaks } from "./tools/checkEnvLeaks.js";

import { auditWcagButtons } from "./tools/auditWcagButtons.js";

import { executeAudit } from "./utils/toolResult.js";

const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

export function createServer() {
  const server = new McpServer(
    { name: "lab6-developer-audit", version: "1.0.0" },
    { capabilities: { tools: {} } }
  );

  server.registerTool(
    "check_env_leaks",
    {
      title: "Environment Leak Audit",
      description:
        "Scan authorized project source files for potential exposed credentials. All sensitive findings are redacted.",
      inputSchema: auditInputSchema,
      outputSchema: auditOutputSchema,
      annotations: READ_ONLY,
    },
    async (input) => executeAudit("check_env_leaks", input, checkEnvLeaks)
  );

  server.registerTool(
    "audit_wcag_buttons",
    {
      title: "Button Accessibility Audit",
      description: "Statically inspect JSX buttons and clickable elements within the authorized workspace.",
      inputSchema: auditInputSchema,
      outputSchema: auditOutputSchema,
      annotations: READ_ONLY,
    },
    async (input) => executeAudit("audit_wcag_buttons", input, auditWcagButtons)
  );

  return server;
}
