import { describe, expect, it } from "vitest";

import { mergePosts, mergePublishedPost } from "./feed.utils";

import type { Post } from "../types/post.types";

const firstPost: Post = {
  _id: "post-1",
  authorUid: "user-1",
  authorName: "Student",
  caption: "First evidence report",
  mediaUrl: null,
  verified: false,
  createdAt: "2026-12-13T08:00:00.000Z",
};

const secondPost: Post = {
  ...firstPost,
  _id: "post-2",
  caption: "Second evidence report",
  createdAt: "2026-12-13T09:00:00.000Z",
};

describe("Delta feed synchronization", () => {
  it("prepends a newer post", () => {
    const result = mergePosts(
      [firstPost],
      [secondPost]
    );

    expect(result).toEqual([
      secondPost,
      firstPost,
    ]);
  });

  it("deduplicates posts by _id", () => {
    const result = mergePosts(
      [firstPost],
      [firstPost]
    );

    expect(result).toHaveLength(1);
  });

  it("does not mutate the previous state", () => {
    const previous = [firstPost];

    const result = mergePosts(
      previous,
      [secondPost]
    );

    expect(previous).toEqual([firstPost]);

    expect(result).not.toBe(previous);
  });

  it("handles repeated real-time events", () => {
    const result = mergePosts(
      [firstPost],
      [secondPost, secondPost]
    );

    expect(result).toHaveLength(2);
  });

  it("preserves live posts when history arrives late", () => {
    const result = mergePosts(
      [secondPost],
      [firstPost]
    );

    expect(result).toEqual([
      secondPost,
      firstPost,
    ]);
  });

  it("preserves existing data for duplicate IDs", () => {
    const duplicate = {
      ...firstPost,
      caption: "Stale history",
    };

    const result = mergePosts(
      [firstPost],
      [duplicate]
    );

    expect(result[0]).toEqual(firstPost);
  });
});

describe("Published post synchronization", () => {
  const post: Post = {
    _id: "post-001",
    authorUid: "user-001",
    authorName: "Test Member",
    caption: "Test evidence",
    mediaUrl: null,
    verified: false,
    createdAt: "2026-12-13T08:00:00.000Z",
  };

  it("inserts a newly published post", () => {
    expect(
      mergePublishedPost([], post)
    ).toEqual([post]);
  });

  it("deduplicates HTTP and Pusher responses", () => {
    const first = mergePublishedPost(
      [],
      post
    );

    const second = mergePublishedPost(
      first,
      post
    );

    expect(second).toHaveLength(1);
  });

  it("does not mutate the previous array", () => {
    const previous: Post[] = [];

    const next = mergePublishedPost(
      previous,
      post
    );

    expect(previous).toHaveLength(0);
    expect(next).toHaveLength(1);
    expect(next).not.toBe(previous);
  });

  it("sorts newest posts first", () => {
    const newer: Post = {
      ...post,
      _id: "post-002",
      createdAt:
        "2026-12-13T09:00:00.000Z",
    };

    const result = mergePublishedPost(
      [post],
      newer
    );

    expect(result[0]?._id).toBe(
      "post-002"
    );
  });
});
