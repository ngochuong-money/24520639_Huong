import {
  describe,
  expect,
  it,
} from "vitest";

import {
  rpcSchema,
  isAllowedOrigin,
  verifyBearer,
  validateProtocol,
  isReadOnlyRemoteTool,
} from "../../packages/mcp-audit/src/security/http-policy.js";

describe("Remote MCP security", () => {
  const origins = new Set([
    "http://127.0.0.1:5173",
  ]);

  const versions = new Set([
    "2025-11-25",
  ]);

  it("allows trusted origins", () => {
    expect(
      isAllowedOrigin(
        "http://127.0.0.1:5173",
        origins,
      ),
    ).toBe(true);
  });

  it("rejects missing origins", () => {
    expect(
      isAllowedOrigin(
        undefined,
        origins,
      ),
    ).toBe(false);
  });

  it("rejects untrusted origins", () => {
    expect(
      isAllowedOrigin(
        "https://example.invalid",
        origins,
      ),
    ).toBe(false);
  });

  it("rejects deceptive origin suffixes", () => {
    expect(
      isAllowedOrigin(
        "http://127.0.0.1:5173.example.invalid",
        origins,
      ),
    ).toBe(false);
  });

  it("rejects invalid authentication", () => {
    expect(
      verifyBearer(
        "Bearer invalid",
        "synthetic-test-token",
      ),
    ).toBe(false);
  });

  it("rejects unsupported RPC methods", () => {
    expect(
      rpcSchema.safeParse({
        jsonrpc: "2.0",
        id: 1,
        method: "execute_shell",
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported protocol versions", () => {
    expect(
      validateProtocol(
        {
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
        },

        "invalid-version",

        versions,
      ),
    ).toBe(false);
  });

  it("rejects remote patch execution", () => {
    expect(
      isReadOnlyRemoteTool(
        "propose_a11y_patch",
      ),
    ).toBe(false);
  });

  it("allows read-only audit tools", () => {
    expect(
      isReadOnlyRemoteTool(
        "audit_wcag_route",
      ),
    ).toBe(true);
  });
});


import { compareEvidence } from "../../packages/mcp-audit/src/reviewer/compare-evidence.js";
import { reviewEvidenceSchema } from "../../packages/mcp-audit/src/reviewer/review.schemas.js";

it("compares measured head and baseline evidence without inventing missing metrics",()=>{
  const base=reviewEvidenceSchema.parse({commit:"a".repeat(40),unavailable:[],routes:[{route:"/",accessibilityViolations:[],accessibilitySnapshot:"",consoleErrorCount:0,failedRequestCount:0,horizontalOverflow:0,performance:{lcpMs:100,cls:0,inpMs:null,traceFile:null}}]});
  const head=structuredClone(base);
  head.routes[0]!.accessibilityViolations.push({id:"button-name",impact:"serious",count:1});
  head.routes[0]!.performance.lcpMs=200;
  expect(compareEvidence(head,base)).toEqual(expect.arrayContaining(["/ accessibility button-name: 0 -> 1","/ lcpMs observed increase: 100 -> 200","/ inpMs NOT MEASURED"]));
  expect(compareEvidence(head)).toEqual(["Baseline unavailable. Regression comparison unavailable."]);
});
