import {
  describe,
  expect,
  it,
} from "vitest";

import {
  mergePendingItems,
} from "../../apps/web/src/features/offline/useOptimisticFeed.js";

import type {
  QueueItem,
} from "../../apps/web/src/features/offline/offline.types.js";

const requestId =
  "00000000-0000-4000-8000-000000000001";

const item: QueueItem = {
  clientRequestId: requestId,

  ownerId: "test-user",

  kind: "POST_LIKE",

  postId: "507f1f77bcf86cd799439011",

  payload: {
    clientRequestId: requestId,
    liked: true,
  },

  createdAt: 1,

  attempts: 0,

  status: "PENDING",
};

describe("Optimistic feed", () => {
  it("does not duplicate a pending request", () => {
    const first = mergePendingItems([], item);

    const second = mergePendingItems(
      first,
      item,
    );

    expect(second).toHaveLength(1);
  });

  it("does not mutate the previous state", () => {
    const original: QueueItem[] = [];

    mergePendingItems(original, item);

    expect(original).toEqual([]);
  });
});
