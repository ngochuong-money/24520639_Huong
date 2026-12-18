import type {
  FeedDelta,
  FeedSnapshot,
} from '@s3t/shared';

interface FeedState extends FeedSnapshot {
  syncing: boolean;
  ready: boolean;
  error: string | null;
  buffer: FeedDelta[];
  deletedPosts: ReadonlySet<string>;
  deletedStories: ReadonlySet<string>;
}

type FeedAction =
  | {
      type: 'SYNC_START';
    }
  | {
      type: 'SYNC_SUCCESS';
      snapshot: FeedSnapshot;
    }
  | {
      type: 'SYNC_ERROR';
      message: string;
    }
  | {
      type: 'DELTA';
      delta: FeedDelta;
    };

export const initialFeedState: FeedState = {
  posts: [],
  stories: [],
  viewer: [],
  syncing: false,
  ready: false,
  error: null,
  buffer: [],
  deletedPosts: new Set<string>(),
  deletedStories: new Set<string>(),
};

function newestFirst(
  first: { createdAt: string },
  second: { createdAt: string },
) {
  return second.createdAt.localeCompare(
    first.createdAt,
  );
}

function applyDelta(
  state: FeedState,
  delta: FeedDelta,
): FeedState {
  switch (delta.type) {
    case 'post.upsert': {
      if (state.deletedPosts.has(delta.post.id)) {
        return state;
      }

      const existing = state.posts.find(
        (post) => post.id === delta.post.id,
      );

      if (
        existing &&
        existing.revision >= delta.post.revision
      ) {
        return state;
      }

      return {
        ...state,

        posts: [
          ...state.posts.filter(
            (post) => post.id !== delta.post.id,
          ),

          delta.post,
        ].sort(newestFirst).slice(0, 100),
      };
    }

    case 'post.remove':
      return {
        ...state,

        posts: state.posts.filter(
          (post) => post.id !== delta.id,
        ),

        viewer: state.viewer.filter(
          (item) => item.postId !== delta.id,
        ),

        deletedPosts: new Set([
          ...state.deletedPosts,
          delta.id,
        ]),
      };

    case 'story.upsert': {
      if (
        state.deletedStories.has(delta.story.id)
      ) {
        return state;
      }

      const existing = state.stories.find(
        (story) => story.id === delta.story.id,
      );

      if (
        existing &&
        existing.revision >= delta.story.revision
      ) {
        return state;
      }

      return {
        ...state,

        stories: [
          ...state.stories.filter(
            (story) => story.id !== delta.story.id,
          ),

          delta.story,
        ].sort(newestFirst).slice(0, 30),
      };
    }

    case 'story.remove':
      return {
        ...state,

        stories: state.stories.filter(
          (story) => story.id !== delta.id,
        ),

        deletedStories: new Set([
          ...state.deletedStories,
          delta.id,
        ]),
      };

    case 'viewer.upsert': {
      if (
        state.deletedPosts.has(delta.viewer.postId)
      ) {
        return state;
      }

      const existing = state.viewer.find(
        (item) =>
          item.postId === delta.viewer.postId,
      );

      if (
        existing &&
        existing.revision >= delta.viewer.revision
      ) {
        return state;
      }

      return {
        ...state,

        viewer: [
          ...state.viewer.filter(
            (item) =>
              item.postId !== delta.viewer.postId,
          ),

          delta.viewer,
        ].slice(-200),
      };
    }
  }
}

export function feedReducer(
  state: FeedState,
  action: FeedAction,
): FeedState {
  switch (action.type) {
    case 'SYNC_START':
      return {
        ...state,
        syncing: true,
        error: null,
        buffer: [],
      };

    case 'SYNC_SUCCESS': {
      const base: FeedState = {
        ...initialFeedState,

        posts: action.snapshot.posts
          .filter(
            (post) =>
              !state.deletedPosts.has(post.id),
          )
          .sort(newestFirst),

        stories: action.snapshot.stories
          .filter(
            (story) =>
              !state.deletedStories.has(story.id),
          )
          .sort(newestFirst),

        viewer: action.snapshot.viewer.filter(
          (item) =>
            !state.deletedPosts.has(item.postId),
        ),

        deletedPosts: state.deletedPosts,
        deletedStories: state.deletedStories,

        ready: true,
      };

      return state.buffer.reduce(
        applyDelta,
        base,
      );
    }

    case 'SYNC_ERROR':
      return {
        ...state,
        syncing: false,
        error: action.message,
        buffer: [],
      };

    case 'DELTA': {
      const updated = applyDelta(
        state,
        action.delta,
      );

      return state.syncing
        ? {
            ...updated,

            buffer: [
              ...state.buffer,
              action.delta,
            ],
          }
        : updated;
    }
  }
}
