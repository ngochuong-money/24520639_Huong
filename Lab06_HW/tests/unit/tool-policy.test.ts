import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  isAllowedTool,
  assertLocalUrl,
  createExecutionBudget,
} from "../../packages/mcp-audit/src/agent/tool-policy.js";

describe("QA tool permissions", () => {
  it("allows authorized inspection tools", () => {
    expect(
      isAllowedTool(
        "custom",
        "scan_env_secrets",
      ),
    ).toBe(true);

    expect(
      isAllowedTool(
        "playwright",
        "browser_snapshot",
      ),
    ).toBe(true);
  });

  it("rejects arbitrary script execution", () => {
    expect(
      isAllowedTool(
        "playwright",
        "browser_evaluate",
      ),
    ).toBe(false);

    expect(
      isAllowedTool(
        "devtools",
        "evaluate_script",
      ),
    ).toBe(false);
  });

  it("rejects arbitrary shell tools", () => {
    expect(
      isAllowedTool(
        "custom",
        "run_shell",
      ),
    ).toBe(false);
  });

  it("rejects external navigation", () => {
    expect(() =>
      assertLocalUrl(
        "https://example.com",
        "http://127.0.0.1:5173",
      ),
    ).toThrow("FORBIDDEN_ORIGIN");
  });

  it("allows the configured application origin", () => {
    expect(
      assertLocalUrl(
        "http://127.0.0.1:5173/justice",
        "http://127.0.0.1:5173",
      ),
    ).toBe(
      "http://127.0.0.1:5173/justice",
    );
  });
});

describe("QA execution budget", () => {
  it("prevents excessive tool calls", () => {
    const budget = createExecutionBudget(
      2,
      10_000,
    );

    budget.consume();
    budget.consume();

    expect(() => budget.consume())
      .toThrow("TOOL_LIMIT_REACHED");
  });

  it("rejects execution after expiration", () => {
    vi.useFakeTimers();

    try {
      const budget = createExecutionBudget(
        30,
        1000,
      );

      vi.advanceTimersByTime(1001);

      expect(() => budget.consume())
        .toThrow("TIME_LIMIT_REACHED");
    } finally {
      vi.useRealTimers();
    }
  });
});
