import { describe, expect, it } from "vitest";

import { scanEnvSource } from "../tools/checkEnvLeaks.js";

import { scanButtonSource } from "../tools/auditWcagButtons.js";

// Synthetic fixtures only: none of these defects exist in the application.
describe("Sprint 3 synthetic defect detection", () => {
  it("detects and redacts a synthetic credential", () => {
    const findings = scanEnvSource("synthetic-fixture.ts", 'const API_SECRET = "synthetic-fixture-only";');

    expect(findings.length).toBeGreaterThan(0);
    expect(JSON.stringify(findings)).not.toContain("synthetic-fixture-only");
  });

  it("detects an inaccessible icon button", () => {
    const findings = scanButtonSource(
      "synthetic-fixture.tsx",
      '<button type="button">\n  <CloseIcon />\n</button>'
    );

    expect(findings.some((finding) => finding.rule === "missing-accessible-name")).toBe(true);
  });

  it("detects a non-semantic clickable element", () => {
    const findings = scanButtonSource("synthetic-fixture.tsx", "<div onClick={handleClick}>Open</div>");

    expect(findings.some((finding) => finding.rule === "non-semantic-click")).toBe(true);
  });

  it("accepts the corrected accessible button", () => {
    const findings = scanButtonSource(
      "synthetic-fixture.tsx",
      '<button type="button" aria-label="Close">\n  <CloseIcon />\n</button>'
    );

    expect(findings).toHaveLength(0);
  });
});
