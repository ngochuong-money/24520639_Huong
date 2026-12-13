import { afterEach, describe, expect, it, vi } from "vitest";

import { publishEvidence } from "../services/uploadPipeline.service";

const KEY = "550e8400-e29b-41d4-a716-446655440000";

const savedPost = {
  _id: "post-1",
  authorUid: "user-1",
  authorName: "Member",
  caption: "Evidence",
  mediaUrl: null,
  verified: false,
  createdAt: "2026-12-13T08:00:00.000Z",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Publish idempotency", () => {
  it("sends the same clientRequestId on every retry", async () => {
    // A Response body can be read once, so each call gets a fresh one.
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response(JSON.stringify(savedPost), { status: 201 })
    );

    vi.stubGlobal("fetch", fetchMock);

    const options = {
      caption: "Evidence",
      file: null,
      requestId: KEY,
      getToken: async () => "token",
      onProgress: () => {},
    };

    await publishEvidence({ ...options, signal: new AbortController().signal });
    await publishEvidence({ ...options, signal: new AbortController().signal });

    const bodies = fetchMock.mock.calls.map(
      ([, init]) => JSON.parse(String(init?.body)) as unknown
    );

    expect(bodies).toEqual([
      { caption: "Evidence", clientRequestId: KEY },
      { caption: "Evidence", clientRequestId: KEY },
    ]);
  });
});
