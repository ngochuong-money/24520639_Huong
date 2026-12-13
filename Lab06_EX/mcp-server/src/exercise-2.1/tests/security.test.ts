import { describe, expect, it, vi } from "vitest";

import path from "node:path";

import { isInsideWorkspace } from "../security/workspace.js";

import { executeAudit } from "../utils/toolResult.js";

describe("Workspace security", () => {
  const root = path.resolve("Lab06_EX");

  it("allows internal files", () => {
    expect(isInsideWorkspace(root, path.join(root, "client/src/App.tsx"))).toBe(true);
  });

  it("rejects parent directories", () => {
    expect(isInsideWorkspace(root, path.dirname(root))).toBe(false);
  });

  it("rejects sibling directories", () => {
    expect(isInsideWorkspace(root, `${root}-outside`)).toBe(false);
  });
});

describe("Structured MCP errors", () => {
  it("returns isError on runtime failure without leaking the error", async () => {
    const logger = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      const result = await executeAudit("check_env_leaks", { directory: ".", maxFindings: 10 }, async () => {
        throw new Error("synthetic-sensitive-error");
      });

      expect(result.isError).toBe(true);
      expect(result.structuredContent.status).toBe("error");
      expect(JSON.stringify(result)).not.toContain("synthetic-sensitive-error");
      expect(logger).toHaveBeenCalled();
    } finally {
      logger.mockRestore();
    }
  });

  it("does not treat findings as runtime errors", async () => {
    const result = await executeAudit("check_env_leaks", { directory: ".", maxFindings: 10 }, async () => ({
      status: "completed",
      tool: "check_env_leaks",
      scannedFiles: 1,
      totalFindings: 1,
      truncated: false,
      findings: [
        {
          file: "test.ts",
          line: 1,
          rule: "hardcoded-secret",
          severity: "error",
          message: "Potential secret.",
          evidence: "[REDACTED]",
        },
      ],
      message: "Audit completed.",
    }));

    expect(result.isError).toBe(false);
    expect(result.structuredContent.totalFindings).toBe(1);
  });
});
