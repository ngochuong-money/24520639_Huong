import { auditOutputSchema } from "../schemas/audit.schema.js";

import type { AuditInput, AuditOutput, AuditToolName, AuditFinding } from "../schemas/audit.schema.js";

type AuditHandler = (input: AuditInput) => Promise<AuditOutput>;

export function buildAuditOutput(
  tool: AuditToolName,
  input: AuditInput,
  scannedFiles: number,
  findings: AuditFinding[],
  message: string
): AuditOutput {
  return {
    status: "completed",
    tool,
    scannedFiles,
    totalFindings: findings.length,
    truncated: findings.length > input.maxFindings,
    findings: findings.slice(0, input.maxFindings),
    message,
  };
}

export function createToolResult(output: AuditOutput) {
  const validated = auditOutputSchema.parse(output);

  return {
    content: [{ type: "text" as const, text: JSON.stringify(validated) }],
    structuredContent: validated,
    // Findings are a successful audit; only execution failures are errors.
    isError: validated.status === "error",
  };
}

export async function executeAudit(tool: AuditToolName, input: AuditInput, handler: AuditHandler) {
  try {
    return createToolResult(await handler(input));
  } catch {
    // stderr only, and no raw exception: it may carry paths or source text.
    console.error(`[MCP] ${tool}: audit execution failed.`);

    return createToolResult({
      status: "error",
      tool,
      scannedFiles: 0,
      totalFindings: 0,
      truncated: false,
      findings: [],
      message: "Audit failed. Check workspace availability and scan limits.",
    });
  }
}
