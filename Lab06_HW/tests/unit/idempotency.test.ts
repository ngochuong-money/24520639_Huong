import {
  describe,
  expect,
  it,
} from "vitest";

import {
  hashRequest,
} from "../../apps/api/src/services/idempotency.service.js";

describe("Idempotency request fingerprint", () => {
  it("ignores object property order", () => {
    expect(
      hashRequest({
        text: "Evidence",
        liked: true,
      }),
    ).toBe(
      hashRequest({
        liked: true,
        text: "Evidence",
      }),
    );
  });

  it("detects different request payloads", () => {
    expect(
      hashRequest({ liked: true }),
    ).not.toBe(
      hashRequest({ liked: false }),
    );
  });

  it("preserves array order", () => {
    expect(
      hashRequest({ media: ["a", "b"] }),
    ).not.toBe(
      hashRequest({ media: ["b", "a"] }),
    );
  });
});
