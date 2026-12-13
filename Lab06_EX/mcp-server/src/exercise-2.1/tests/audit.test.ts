import { describe, expect, it } from "vitest";

import { auditInputSchema, auditOutputSchema } from "../schemas/audit.schema.js";

import { scanEnvSource } from "../tools/checkEnvLeaks.js";

import { scanButtonSource } from "../tools/auditWcagButtons.js";

// Every defect below is a synthetic fixture string, never application code.

describe("MCP input contracts", () => {
  it("accepts authorized directories", () => {
    expect(auditInputSchema.safeParse({ directory: "client/src", maxFindings: 50 }).success).toBe(true);
  });

  it("rejects path traversal", () => {
    expect(auditInputSchema.safeParse({ directory: "../../", maxFindings: 50 }).success).toBe(false);
  });

  it("rejects absolute paths", () => {
    expect(auditInputSchema.safeParse({ directory: "C:/Users", maxFindings: 50 }).success).toBe(false);
  });

  it("rejects excessive findings", () => {
    expect(auditInputSchema.safeParse({ directory: ".", maxFindings: 1000 }).success).toBe(false);
  });

  it("rejects unknown properties", () => {
    expect(
      auditInputSchema.safeParse({ directory: ".", maxFindings: 50, allowOutsideWorkspace: true }).success
    ).toBe(false);
  });
});

describe("Environment leak detection", () => {
  const syntheticSecret = 'const API_SECRET = "synthetic-test-secret";';

  it("detects hardcoded synthetic secrets", () => {
    expect(scanEnvSource("client/src/test.ts", syntheticSecret)).toHaveLength(1);
  });

  it("redacts secret values", () => {
    const findings = scanEnvSource("client/src/test.ts", syntheticSecret);

    expect(JSON.stringify(findings)).not.toContain("synthetic-test-secret");
    expect(findings[0]?.evidence).toBe("[REDACTED]");
  });

  it("allows server environment references", () => {
    expect(scanEnvSource("server/src/config.ts", "const secret = process.env.API_SECRET;")).toHaveLength(0);
  });

  it("detects private key markers", () => {
    expect(scanEnvSource("server/src/config.ts", "-----BEGIN PRIVATE KEY-----")).toHaveLength(1);
  });

  it("detects sensitive VITE variables", () => {
    expect(
      scanEnvSource("client/src/config.ts", "const secret = import.meta.env.VITE_R2_SECRET_ACCESS_KEY;")
    ).toHaveLength(1);
  });

  it("allows public Firebase API configuration", () => {
    expect(
      scanEnvSource("client/src/firebase.ts", "const key = import.meta.env.VITE_FIREBASE_API_KEY;")
    ).toHaveLength(0);
  });
});

describe("WCAG button audit", () => {
  const rules = (source: string) =>
    scanButtonSource("client/src/Test.tsx", source).map((finding) => finding.rule);

  it("detects clickable div elements", () => {
    expect(rules("<div onClick={handleClick}>Open</div>")).toContain("non-semantic-click");
  });

  it("detects missing button type", () => {
    expect(rules("<button>Open</button>")).toContain("missing-button-type");
  });

  it("detects empty accessible names", () => {
    expect(rules('<button type="button"></button>')).toContain("missing-accessible-name");
  });

  it("accepts accessible text buttons", () => {
    expect(rules('<button type="button">Open</button>')).toHaveLength(0);
  });

  it("accepts labelled icon buttons", () => {
    expect(rules('<button type="button" aria-label="Close"><Icon /></button>')).toHaveLength(0);
  });
});

describe("MCP output contracts", () => {
  it("accepts structured audit output", () => {
    expect(
      auditOutputSchema.safeParse({
        status: "completed",
        tool: "check_env_leaks",
        scannedFiles: 1,
        totalFindings: 0,
        truncated: false,
        findings: [],
        message: "Audit completed.",
      }).success
    ).toBe(true);
  });
});
