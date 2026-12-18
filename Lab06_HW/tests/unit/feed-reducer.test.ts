import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  feedReducer,
  initialFeedState,
} from '../../apps/web/src/features/justice/feed.reducer.js';

import type {
  PublicPost,
} from '../../packages/shared/src/index.js';

const post: PublicPost = {
  id: '507f1f77bcf86cd799439011',
  author: 'Community member',
  text: 'Test evidence',
  mediaIds: [],
  likeCount: 0,
  verifyCount: 0,
  revision: 1,
  createdAt: '2026-12-17T00:00:00.000Z',
};

describe('Feed delta reducer', () => {
  it('deduplicates repeated events', () => {
    const action = {
      type: 'DELTA',
      delta: {
        type: 'post.upsert',
        post,
      },
    } as const;

    const first = feedReducer(
      initialFeedState,
      action,
    );

    const second = feedReducer(first, action);

    expect(second.posts).toHaveLength(1);
  });

  it('ignores out-of-order revisions', () => {
    const updated = feedReducer(
      initialFeedState,
      {
        type: 'DELTA',
        delta: {
          type: 'post.upsert',
          post: {
            ...post,
            revision: 3,
            likeCount: 2,
          },
        },
      },
    );

    const stale = feedReducer(updated, {
      type: 'DELTA',
      delta: {
        type: 'post.upsert',
        post,
      },
    });

    expect(stale.posts[0]?.likeCount).toBe(2);
  });

  it('preserves live events during history loading', () => {
    const loading = feedReducer(
      initialFeedState,
      {
        type: 'SYNC_START',
      },
    );

    const live = feedReducer(loading, {
      type: 'DELTA',
      delta: {
        type: 'post.upsert',
        post: {
          ...post,
          revision: 2,
          likeCount: 1,
        },
      },
    });

    const synced = feedReducer(live, {
      type: 'SYNC_SUCCESS',
      snapshot: {
        posts: [post],
        stories: [],
        viewer: [],
      },
    });

    expect(synced.posts[0]?.revision).toBe(2);
    expect(synced.posts[0]?.likeCount).toBe(1);
  });

  it('does not resurrect a removed post', () => {
    const removed = feedReducer(
      initialFeedState,
      {
        type: 'DELTA',
        delta: {
          type: 'post.remove',
          id: post.id,
        },
      },
    );

    const stale = feedReducer(removed, {
      type: 'DELTA',
      delta: {
        type: 'post.upsert',
        post,
      },
    });

    expect(stale.posts).toHaveLength(0);
  });

  it('preserves reducer input immutably', () => {
    const previous = initialFeedState;

    feedReducer(previous, {
      type: 'DELTA',
      delta: {
        type: 'post.upsert',
        post,
      },
    });

    expect(previous.posts).toEqual([]);
  });
});
