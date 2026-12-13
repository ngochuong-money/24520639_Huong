import { describe, expect, it } from "vitest";

import { patchSchema } from "../schemas/patch.schema.js";

import { createApprovalGate } from "../security/approval.js";

import { replaceExactText } from "../tools/sourceTools.js";

const patch = {
  file: "client/src/Test.tsx",
  expectedHash: "a".repeat(64),
  oldText: "<button>Open</button>",
  newText: '<button type="button">Open</button>',
  reason: "Prevent unintended submission.",
};

describe("Patch security", () => {
  it("accepts authorized source paths", () => {
    expect(patchSchema.safeParse(patch).success).toBe(true);
  });

  it("rejects environment files", () => {
    expect(patchSchema.safeParse({ ...patch, file: "client/.env" }).success).toBe(false);
  });

  it("rejects traversal", () => {
    expect(patchSchema.safeParse({ ...patch, file: "client/src/../../server/test.ts" }).success).toBe(false);
  });

  it("rejects unknown properties", () => {
    expect(patchSchema.safeParse({ ...patch, approved: true }).success).toBe(false);
  });
});

describe("Human approval", () => {
  it("denies unapproved mutations", () => {
    expect(createApprovalGate().consume(patch)).toBe(false);
  });

  it("allows an approved patch once", () => {
    const gate = createApprovalGate();

    gate.grant(patch);

    expect(gate.consume(patch)).toBe(true);
    expect(gate.consume(patch)).toBe(false);
  });

  it("rejects modified approved patches", () => {
    const gate = createApprovalGate();

    gate.grant(patch);

    expect(gate.consume({ ...patch, newText: "Different content" })).toBe(false);
  });

  it("blocks mutations after denial", () => {
    const gate = createApprovalGate();

    gate.grant(patch);
    gate.deny();

    expect(gate.consume(patch)).toBe(false);
    expect(gate.grant(patch)).toBe(false);
  });
});

describe("Exact patch replacement", () => {
  it("replaces one matching occurrence", () => {
    expect(replaceExactText("Hello world", "world", "Lab 6")).toBe("Hello Lab 6");
  });

  it("rejects missing source text", () => {
    expect(() => replaceExactText("Hello", "Missing", "Replacement")).toThrow();
  });

  it("rejects ambiguous replacements", () => {
    expect(() => replaceExactText("button button", "button", "div")).toThrow();
  });
});
