import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  requireUserConsent,
} from "../../apps/web/src/features/webmcp/webmcp.consent.js";

const request = {
  title: "Test consent",
  description: "Approve draft",
  content: "Isolated test fixture",
};

describe("WebMCP consent boundary", () => {
  it("allows approved consent", async () => {
    const confirm = vi.fn(
      async () => true,
    );

    await expect(
      requireUserConsent(
        {
          requestUserInteraction:
            callback => callback(),
        },

        request,

        confirm,
      ),
    ).resolves.toBeUndefined();

    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it("rejects denied consent", async () => {
    await expect(
      requireUserConsent(
        {
          requestUserInteraction:
            callback => callback(),
        },

        request,

        async () => false,
      ),
    ).rejects.toMatchObject({
      code: "CONSENT_DENIED",
    });
  });

  it("rejects unsupported consent API", async () => {
    await expect(
      requireUserConsent(
        undefined,

        request,

        async () => true,
      ),
    ).rejects.toMatchObject({
      code: "CONSENT_UNAVAILABLE",
    });
  });

  it("rejects failed user interaction", async () => {
    await expect(
      requireUserConsent(
        {
          requestUserInteraction:
            async () => {
              throw new Error(
                "Interaction failed",
              );
            },
        },

        request,

        async () => true,
      ),
    ).rejects.toMatchObject({
      code: "CONSENT_FAILED",
    });
  });

  it("does not invoke consent twice", async () => {
    const confirm = vi.fn(
      async () => true,
    );

    await requireUserConsent(
      {
        requestUserInteraction:
          async callback => {
            await callback();
            return callback();
          },
      },

      request,

      confirm,
    );

    expect(confirm).toHaveBeenCalledTimes(1);
  });
});
