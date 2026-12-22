import {
  describe,
  expect,
  it,
} from "vitest";

import {
  MAX_AGENT_STEPS,
  MAX_TOOL_CALLS,
  qaRequestSchema,
} from "../../packages/mcp-audit/src/agent/qa.schemas.js";

describe("Bounded QA agent contracts", () => {
  it("uses the assignment step limit", () => {
    expect(MAX_AGENT_STEPS).toBe(15);
  });

  it("defines a separate tool-call limit", () => {
    expect(MAX_TOOL_CALLS).toBe(30);
  });

  it("accepts valid local routes", () => {
    expect(
      qaRequestSchema.safeParse({
        route: "/justice/reels",
        viewport: "mobile",
        mode: "audit",
      }).success,
    ).toBe(true);
  });

  it("rejects external URLs", () => {
    expect(
      qaRequestSchema.safeParse({
        route: "https://example.com",
      }).success,
    ).toBe(false);
  });

  it("rejects injected approval fields", () => {
    expect(
      qaRequestSchema.safeParse({
        route: "/justice",
        approved: true,
        role: "ADMIN",
      }).success,
    ).toBe(false);
  });

  it("rejects path traversal", () => {
    expect(
      qaRequestSchema.safeParse({
        route: "/../../.env",
      }).success,
    ).toBe(false);
  });
});
